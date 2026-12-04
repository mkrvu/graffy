namespace GraffyApi.Domain;

// День, в который пользователь заходил в приложение. Нужен для показателя «Активность»
// (дни входа за последние 90 дней) и для бледнения графа при неактивности.
public class UserActivityDay
{
    public Guid UserId { get; set; }
    public DateOnly Day { get; set; }
}
