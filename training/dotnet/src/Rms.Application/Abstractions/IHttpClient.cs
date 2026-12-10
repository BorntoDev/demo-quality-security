using System.Net.Http.Json;

namespace Rms.Application.Abstractions;

public sealed record HttpResult(int Status, bool Ok);

/// <summary>
/// Outbound HTTP calls (e.g. webhooks) go through this abstraction, so tests can replace it
/// with a mock instead of calling the network. Port of apps/api/src/common/http/http-client.ts.
/// </summary>
public interface IHttpClient
{
    Task<HttpResult> PostJsonAsync(string url, object body, CancellationToken cancellationToken = default);
}

/// <summary>Production implementation over <see cref="HttpClient"/> (create it via IHttpClientFactory in a real app).</summary>
public sealed class HttpClientAdapter(HttpClient http) : IHttpClient
{
    public async Task<HttpResult> PostJsonAsync(string url, object body, CancellationToken cancellationToken = default)
    {
        using var response = await http.PostAsJsonAsync(url, body, cancellationToken).ConfigureAwait(false);
        return new HttpResult((int)response.StatusCode, response.IsSuccessStatusCode);
    }
}
