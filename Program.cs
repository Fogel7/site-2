// =====================================================================
// Program.cs — Star Wars: Jedi or Sith — server
// =====================================================================
// What this file does, in order:
//   1. Serves the static client (everything in wwwroot/: index.html,
//      quiz.html, jedi.html, sith.html, challenge.html, style.css,
//      script.js) so the whole site runs from a single "dotnet run".
//   2. Exposes a tiny scoreboard API used by challenge.html:
//        GET  /scores            -> { "jedi": 0, "sith": 0 }
//        POST /scores/{faction}  -> adds 1 point to "jedi" or "sith"
//
// The scoreboard lives only in memory (see FactionScores below), so it
// resets every time the server restarts — exactly as requested.
//
// To run:    dotnet run
// Then open the URL printed in the console (e.g. http://localhost:5000)
// =====================================================================

var builder = WebApplication.CreateBuilder(args);

// Default address if nothing else is configured. Some environments
// (cloud IDEs, devcontainers, etc.) set their own port via the
// ASPNETCORE_URLS or PORT environment variable, which will override
// this — always check the "Now listening on: ..." line the console
// prints when the server starts, and use that exact URL.
builder.WebHost.UseUrls("http://localhost:5000");

// Allow the client to call the API even from a different origin.
// Useful if you ever open the HTML files directly or serve them from
// a separate dev server while working on the front end.
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

app.UseCors();

// Serve the client files from wwwroot/.
// UseDefaultFiles makes "/" automatically return wwwroot/index.html.
app.UseDefaultFiles();
app.UseStaticFiles();

// ---------------------------------------------------------------
// In-memory scoreboard (Jedi points vs. Sith points)
// ---------------------------------------------------------------
var scores = new FactionScores();

// GET /scores -> current totals for both factions
app.MapGet("/scores", () => Results.Ok(scores.ToResponse()));

// POST /scores/{faction} -> add one point to "jedi" or "sith"
app.MapPost("/scores/{faction}", (string faction) =>
{
    var normalized = faction.Trim().ToLowerInvariant();

    if (normalized is not ("jedi" or "sith"))
    {
        return Results.BadRequest(new { error = "faction must be 'jedi' or 'sith'" });
    }

    scores.AddPoint(normalized);
    return Results.Ok(scores.ToResponse());
});

app.Run();

// =====================================================================
// FactionScores — a small thread-safe holder for the two running totals.
// Kept as its own class so it's easy to find and swap out later
// (e.g. for a real database) without touching the endpoints above.
// =====================================================================
class FactionScores
{
    private int _jedi;
    private int _sith;
    private readonly object _lock = new();

    public void AddPoint(string faction)
    {
        lock (_lock)
        {
            if (faction == "jedi") _jedi++;
            else if (faction == "sith") _sith++;
        }
    }

    public object ToResponse()
    {
        lock (_lock)
        {
            return new { jedi = _jedi, sith = _sith };
        }
    }
}
