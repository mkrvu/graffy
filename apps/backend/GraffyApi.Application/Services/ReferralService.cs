using GraffyApi.Data;
using GraffyApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

public interface IReferralService
{
    Task OnReferredAsync(Guid referrerId, Guid newUserId);
}

// Пришедший по реферальной ссылке автоматически попадает в клан пригласившего.
// Если у пригласившего клана нет, клан создаётся: название и ник — ник пригласившего, цвет — его цвет графа.
public class ReferralService : IReferralService
{
    private readonly AppDbContext _db;
    private readonly ILogger<ReferralService> _log;

    public ReferralService(AppDbContext db, ILogger<ReferralService> log)
    {
        _db = db;
        _log = log;
    }

    public async Task OnReferredAsync(Guid referrerId, Guid newUserId)
    {
        try
        {
            var referrer = await _db.Users.FirstOrDefaultAsync(u => u.Id == referrerId);
            if (referrer == null || referrer.IsGuest) return;
            if (await _db.ClanMembers.AnyAsync(m => m.UserId == newUserId)) return;

            var membership = await _db.ClanMembers.FirstOrDefaultAsync(m => m.UserId == referrerId);
            Guid clanId;
            if (membership != null) clanId = membership.ClanId;
            else
            {
                var nick = referrer.Nickname;
                for (var i = 0; await _db.Clans.AnyAsync(c => c.Nickname == nick); i++)
                    nick = (referrer.Nickname.Length > 16 ? referrer.Nickname[..16] : referrer.Nickname) + (char)('a' + i % 26) + (char)('a' + i / 26 % 26);

                var clan = new Clan
                {
                    Id = Guid.NewGuid(),
                    Name = referrer.Nickname,
                    Nickname = nick,
                    Color = GraphPalette.Normalize(referrer.GraphColor),
                    LeaderId = referrerId,
                    InviteToken = Convert.ToHexString(Guid.NewGuid().ToByteArray()).ToLowerInvariant(),
                    CreatedAt = DateTime.UtcNow,
                };
                _db.Clans.Add(clan);
                _db.ClanMembers.Add(new ClanMember { ClanId = clan.Id, UserId = referrerId, JoinedAt = DateTime.UtcNow });
                clanId = clan.Id;
            }

            var count = await _db.ClanMembers.CountAsync(m => m.ClanId == clanId);
            if (count >= ClanService.MemberLimit) { await _db.SaveChangesAsync(); return; }

            _db.ClanMembers.Add(new ClanMember { ClanId = clanId, UserId = newUserId, JoinedAt = DateTime.UtcNow });
            await _db.SaveChangesAsync();
        }
        catch (Exception e)
        {
            // Регистрация важнее автоклана — ошибку только логируем.
            _log.LogWarning(e, "Referral clan join failed for {User}", newUserId);
        }
    }
}
