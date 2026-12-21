package com.sigmapay;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;

class ApiTestClientTest {
  @Test
  void TC_API_CLIENT_001_sends_json_requests_to_the_configured_api() throws Exception {
    HttpClient httpClient = mock(HttpClient.class);
    @SuppressWarnings("unchecked")
    HttpResponse<String> response = (HttpResponse<String>) mock(HttpResponse.class);
    when(response.statusCode()).thenReturn(201);
    when(response.body()).thenReturn("{\"success\":true}");
    doReturn(response).when(httpClient).send(
        any(HttpRequest.class),
        org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());

    ApiTestClient client = new ApiTestClient(URI.create("http://localhost:3001"), httpClient);
    ApiResponse result = client.post("/api/accounts/register", "{\"username\":\"sample\"}");

    assertEquals(201, result.status());
    assertEquals("{\"success\":true}", result.body());
    ArgumentCaptor<HttpRequest> request = ArgumentCaptor.forClass(HttpRequest.class);
    verify(httpClient).send(
        request.capture(),
        org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
    assertEquals("POST", request.getValue().method());
    assertEquals(URI.create("http://localhost:3001/api/accounts/register"), request.getValue().uri());
    assertEquals("application/json", request.getValue().headers().firstValue("Content-Type").orElseThrow());
    verifyNoMoreInteractions(httpClient);
  }

  @ParameterizedTest
  @ValueSource(strings = {"GET", "DELETE"})
  void TC_API_CLIENT_002_preserves_error_responses_and_sends_bodyless_requests(String method) throws Exception {
    HttpClient httpClient = mock(HttpClient.class);
    @SuppressWarnings("unchecked")
    HttpResponse<String> response = (HttpResponse<String>) mock(HttpResponse.class);
    when(response.statusCode()).thenReturn(404);
    when(response.body()).thenReturn("{\"success\":false}");
    doReturn(response).when(httpClient).send(any(HttpRequest.class),
        org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());

    String path = "/api/payments/recurring/P-1?userId=U-7";
    ApiTestClient client = new ApiTestClient(URI.create("http://localhost:3001"), httpClient);
    ApiResponse result = method.equals("GET") ? client.get(path) : client.delete(path);

    assertEquals(404, result.status());
    assertEquals("{\"success\":false}", result.body());
    ArgumentCaptor<HttpRequest> request = ArgumentCaptor.forClass(HttpRequest.class);
    verify(httpClient).send(request.capture(),
        org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
    assertEquals(method, request.getValue().method());
    assertEquals(URI.create("http://localhost:3001" + path), request.getValue().uri());
    assertEquals(0, request.getValue().bodyPublisher().orElseThrow().contentLength());
    assertTrue(request.getValue().headers().firstValue("Content-Type").isEmpty());
    verifyNoMoreInteractions(httpClient);
  }
}
