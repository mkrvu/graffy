using System.Security.Claims;
using GraffyApi.Contracts;
using GraffyApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GraffyApi.Controllers;

[Authorize]
[ApiController]
[Route("api/graph")]
[Produces("application/json")]
public class GraphController : ControllerBase
{
    private readonly IGraphService _graph;

    public GraphController(IGraphService graph) => _graph = graph;

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    /// <summary>Мой граф: история выполненного, цвет и статистика для виджета</summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(PersonalGraphDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyGraph()
    {
        var g = await _graph.GetPersonalAsync(UserId);
        return g == null ? NotFound() : Ok(g);
    }

    /// <summary>Граф другого пользователя (только участника своего клана)</summary>
    [HttpGet("users/{id:guid}")]
    [ProducesResponseType(typeof(PersonalGraphDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUserGraph(Guid id)
    {
        var r = await _graph.GetUserForViewerAsync(UserId, id);
        if (r.Forbidden) return Forbid();
        return r.Data == null ? NotFound() : Ok(r.Data);
    }

    /// <summary>Графы участников моего клана</summary>
    [HttpGet("clan")]
    [ProducesResponseType(typeof(ClanGraphDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetClanGraph()
    {
        var g = await _graph.GetClanAsync(UserId);
        return g == null ? NoContent() : Ok(g);
    }

    /// <summary>Общая карта всех пользователей</summary>
    [HttpGet("global")]
    [ProducesResponseType(typeof(GlobalMapDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGlobal() => Ok(await _graph.GetGlobalAsync(UserId));
}
