using GraffyApi.Auth;
using GraffyApi.Common;
using GraffyApi.Contracts;
using GraffyApi.Data;
using GraffyApi.Domain;
using GraffyApi.Validation;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

public interface IAuthService
{
    Task<ServiceResult<AuthResponse>> RegisterAsync(RegisterRequest request);
    Task<ServiceResult<AuthResponse>> LoginAsync(LoginRequest request);
    Task<AuthResponse> GuestAsync();
    Task<ServiceResult<AuthResponse>> RefreshAsync(string refreshToken);
    Task<bool> LogoutAsync(string refreshToken);
    Task<UserDto?> GetCurrentUserAsync(Guid userId);
}

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IJwtService _jwt;
    private readonly IConfiguration _config;
    private readonly IReferralService _referrals;

    public AuthService(AppDbContext db, IJwtService jwt, IConfiguration config, IReferralService referrals)
    {
        _db = db;
        _jwt = jwt;
        _config = config;
        _referrals = referrals;
    }

    public async Task<ServiceResult<AuthResponse>> RegisterAsync(RegisterRequest request)
    {
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        if (!email.Contains('@') || email.Length < 3)
            return ServiceResult<AuthResponse>.Failure("Введите корректный email");
        if ((request.Password ?? string.Empty).Length < 6)
            return ServiceResult<AuthResponse>.Failure("Пароль — минимум 6 символов");

        if (await _db.Users.AnyAsync(u => u.Email == email))
            return ServiceResult<AuthResponse>.Failure("Email уже зарегистрирован");

        // Ник генерируется случайно (его можно сменить в профиле); явный ник — для обратной совместимости.
        string nickname;
        if (!string.IsNullOrWhiteSpace(request.Nickname))
        {
            var nicknameError = NicknameValidator.Validate(request.Nickname);
            if (nicknameError != null) return ServiceResult<AuthResponse>.Failure(nicknameError);
            if (await _db.Users.AnyAsync(u => u.Nickname == request.Nickname))
                return ServiceResult<AuthResponse>.Failure("Никнейм уже занят");
            nickname = request.Nickname;
        }
        else nickname = await UserBootstrap.UniqueNicknameAsync(_db);

        User? referrer = null;
        if (!string.IsNullOrWhiteSpace(request.ReferralCode))
        {
            var code = request.ReferralCode.Trim().ToUpperInvariant();
            referrer = await _db.Users.FirstOrDefaultAsync(u => u.ReferralCode == code && !u.IsGuest);
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Nickname = nickname,
            GraphColor = GraphPalette.Default,
            CreatedAt = DateTime.UtcNow,
            LastActiveAt = DateTime.UtcNow,
            EmailConfirmed = false,
            ReferredByUserId = referrer?.Id,
            ReferralCode = await UserBootstrap.UniqueReferralCodeAsync(_db),
        };

        _db.Users.Add(user);
        UserBootstrap.AddDefaultSpheres(_db, user.Id);
        _db.UserActivityDays.Add(new UserActivityDay { UserId = user.Id, Day = DateOnly.FromDateTime(DateTime.UtcNow) });
        await _db.SaveChangesAsync();

        if (referrer != null) await _referrals.OnReferredAsync(referrer.Id, user.Id);

        return ServiceResult<AuthResponse>.Success(await BuildAuthResponseAsync(user));
    }

    public async Task<AuthResponse> GuestAsync()
    {
        var id = Guid.NewGuid();
        var user = new User
        {
            Id = id,
            Email = $"guest-{id:N}@guest.graffy",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N")),
            Nickname = await UserBootstrap.UniqueNicknameAsync(_db),
            Name = "Гость",
            GraphColor = GraphPalette.Default,
            // Граф гостя «растёт» с начала демо-истории.
            CreatedAt = DateTime.UtcNow.AddDays(-76),
            LastActiveAt = DateTime.UtcNow,
            IsGuest = true,
        };
        _db.Users.Add(user);
        var spheres = UserBootstrap.AddDefaultSpheres(_db, id);
        UserBootstrap.AddGuestDemo(_db, user, spheres);
        await _db.SaveChangesAsync();
        return await BuildAuthResponseAsync(user);
    }

    public async Task<ServiceResult<AuthResponse>> LoginAsync(LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email.Trim().ToLowerInvariant());
        if (user == null || user.IsGuest || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return ServiceResult<AuthResponse>.Failure("Неверный email или пароль");

        return ServiceResult<AuthResponse>.Success(await BuildAuthResponseAsync(user));
    }

    public async Task<ServiceResult<AuthResponse>> RefreshAsync(string refreshToken)
    {
        var token = await _db.RefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.Token == refreshToken);

        if (token == null || !token.IsActive)
            return ServiceResult<AuthResponse>.Failure("Недействительный или истёкший refresh-токен");

        token.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return ServiceResult<AuthResponse>.Success(await BuildAuthResponseAsync(token.User));
    }

    public async Task<bool> LogoutAsync(string refreshToken)
    {
        var token = await _db.RefreshTokens.Include(rt => rt.User).FirstOrDefaultAsync(rt => rt.Token == refreshToken);
        if (token == null) return false;

        // Гость при выходе удаляется вместе со всеми данными — в гостевом режиме ничего не сохраняется.
        if (token.User.IsGuest)
        {
            await GuestCleanup.DeleteUsersAsync(_db, new[] { token.UserId });
            return true;
        }

        token.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<UserDto?> GetCurrentUserAsync(Guid userId)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        return user == null ? null : MapToDto(user);
    }

    private async Task<AuthResponse> BuildAuthResponseAsync(User user)
    {
        var accessToken = _jwt.GenerateAccessToken(user);
        var refreshToken = _jwt.GenerateRefreshToken();
        var days = int.Parse(_config["JWT_REFRESH_TOKEN_DAYS"] ?? "30");

        _db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = refreshToken,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddDays(days)
        });
        await _db.SaveChangesAsync();

        return new AuthResponse(accessToken, refreshToken, MapToDto(user));
    }

    public static UserDto MapToDto(User u)
    {
        var (level, xpInLevel, xpForLevel, progress) = LevelCalculator.GetProgress(u.Xp);
        return new(u.Id, u.IsGuest ? string.Empty : u.Email, u.Nickname, u.AvatarUrl, u.Bio, u.City, u.GraphColor, u.Xp, u.Role.ToString(),
            level, xpInLevel, xpForLevel, progress, u.Name, u.CoverUrl, u.DarkTheme, u.IsGuest, u.ReferralCode, u.CreatedAt);
    }
}
