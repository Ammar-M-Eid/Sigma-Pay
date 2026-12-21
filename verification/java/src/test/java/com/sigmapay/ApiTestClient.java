package com.sigmapay;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

record ApiResponse(int status, String body) {}

final class ApiTestClient {
  private final URI baseUri;
  private final HttpClient httpClient;

  ApiTestClient(URI baseUri, HttpClient httpClient) {
    this.baseUri = baseUri;
    this.httpClient = httpClient;
  }

  ApiResponse get(String path) throws IOException, InterruptedException {
    return send("GET", path, null);
  }

  ApiResponse post(String path, String json) throws IOException, InterruptedException {
    return send("POST", path, json);
  }

  ApiResponse delete(String path) throws IOException, InterruptedException {
    return send("DELETE", path, null);
  }

  private ApiResponse send(String method, String path, String json) throws IOException, InterruptedException {
    HttpRequest.Builder request = HttpRequest.newBuilder(baseUri.resolve(path))
        .timeout(Duration.ofSeconds(10));
    if (json == null) {
      request.method(method, HttpRequest.BodyPublishers.noBody());
    } else {
      request.header("Content-Type", "application/json")
          .method(method, HttpRequest.BodyPublishers.ofString(json));
    }

    HttpResponse<String> response = httpClient.send(request.build(), HttpResponse.BodyHandlers.ofString());
    return new ApiResponse(response.statusCode(), response.body());
  }
}
