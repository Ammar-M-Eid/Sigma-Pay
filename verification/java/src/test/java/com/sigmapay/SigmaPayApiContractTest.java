package com.sigmapay;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class SigmaPayApiContractTest {
  private static final ApiTestClient api = new ApiTestClient(
      URI.create(System.getenv().getOrDefault("SIGMAPAY_API_URL", "http://127.0.0.1:3001")),
      HttpClient.newHttpClient());

  @BeforeAll
  static void requireRunningBackend() throws IOException, InterruptedException {
    ApiResponse health = api.get("/health");
    assertEquals(200, health.status(), "Start the backend before running API contract tests.");
    assertTrue(health.body().contains("\"status\":\"ok\""));
  }

  @Test
  void TC_API_001_health_route_identifies_the_demo_service() throws Exception {
    ApiResponse response = api.get("/health");

    assertEquals(200, response.status());
    assertTrue(response.body().contains("\"mode\":\"demo\""));
    assertTrue(response.body().contains("\"database\":\"memory\""));
  }

  @Test
  void TC_AUTH_010_registers_logs_in_and_hides_password_hashes() throws Exception {
    TestUser user = registerUser();

    ApiResponse account = api.get("/api/accounts/" + user.id());
    assertEquals(200, account.status());
    assertFalse(account.body().contains("passwordHash"));

    ApiResponse login = api.post("/api/accounts/login",
        "{\"email\":\"" + user.email() + "\",\"password\":\"StrongPass1\"}");
    assertEquals(200, login.status());
    assertTrue(login.body().contains("\"success\":true"));

    ApiResponse rejected = api.post("/api/accounts/login",
        "{\"email\":\"" + user.email() + "\",\"password\":\"WrongPass1\"}");
    assertEquals(401, rejected.status());

    ApiResponse duplicate = api.post("/api/accounts/register", registrationJson(user));
    assertEquals(400, duplicate.status());
  }

  @Test
  void TC_BUDGET_005_creates_a_budget_and_tracks_expense_alerts_and_trends() throws Exception {
    String userId = "budget-" + UUID.randomUUID();
    ApiResponse created = api.post("/api/budgets/create",
        "{\"userId\":\"" + userId + "\",\"totalAmount\":1000,\"startDate\":\"2026-01-01\",\"endDate\":\"2026-12-31\",\"categories\":[\"Food\"]}");
    assertEquals(200, created.status());
    assertTrue(created.body().contains("\"success\":true"));

    ApiResponse expense = api.post("/api/budgets/expense",
        "{\"userId\":\"" + userId + "\",\"amount\":850,\"category\":\"Food\",\"date\":\"2026-06-01\",\"paymentMethod\":\"card\"}");
    assertTrue(expense.body().contains("\"success\":true"));

    ApiResponse trends = api.get("/api/budgets/" + userId + "/trends");
    assertTrue(trends.body().contains("\"category\":\"Food\""));
    assertTrue(trends.body().contains("\"amount\":850"));

    ApiResponse alerts = api.post("/api/budgets/" + userId + "/alerts/check", "{\"thresholdPercent\":80}");
    assertTrue(alerts.body().contains("\"alerts\":[{"));
  }

  @Test
  void TC_GOAL_003_creates_a_goal_and_tracks_contributions() throws Exception {
    String userId = "goal-" + UUID.randomUUID();
    ApiResponse created = api.post("/api/goals/create",
        "{\"userId\":\"" + userId + "\",\"goalType\":\"Emergency fund\",\"targetAmount\":200,\"deadline\":\"2099-12-31\",\"priorityLevel\":\"high\"}");
    assertEquals(200, created.status());
    String goalId = jsonString(created.body(), "goalId");

    ApiResponse contribution = api.post("/api/goals/" + goalId + "/contributions",
        "{\"userId\":\"" + userId + "\",\"amount\":150}");
    assertEquals(200, contribution.status());

    ApiResponse progress = api.get("/api/goals/" + goalId + "/progress?userId=" + userId);
    assertTrue(progress.body().contains("\"percentageComplete\":75"));
    assertTrue(progress.body().contains("\"remainingAmount\":{\"amount\":50"));
  }

  @Test
  void TC_GOAL_004_completes_the_diagram_goal_and_rejects_invalid_contributions() throws Exception {
    String userId = "U-7-" + UUID.randomUUID();
    ApiResponse created = api.post("/api/goals/create",
        "{\"userId\":\"" + userId + "\",\"goalType\":\"Emergency fund\",\"targetAmount\":5000,\"deadline\":\"2099-12-31\",\"priorityLevel\":\"high\"}");
    assertEquals(200, created.status());
    String goalId = jsonString(created.body(), "goalId");
    String contributionPath = "/api/goals/" + goalId + "/contributions";
    assertEquals(200, api.post(contributionPath, contributionJson(userId, 4500)).status());
    assertTrue(api.get("/api/goals/" + userId).body().contains("\"state\":\"Active\""));
    assertEquals(400, api.post(contributionPath, contributionJson(userId, 0)).status());
    assertEquals(400, api.post(contributionPath, contributionJson("another-user", 500)).status());
    assertEquals(400, api.post("/api/goals/missing/contributions", contributionJson(userId, 500)).status());
    assertTrue(api.get("/api/goals/" + goalId + "/progress?userId=" + userId).body().contains("\"percentageComplete\":90"));
    assertEquals(200, api.post(contributionPath, contributionJson(userId, 500)).status());
    assertTrue(api.get("/api/goals/" + userId).body().contains("\"state\":\"Completed\""));
    assertTrue(api.get("/api/goals/" + goalId + "/progress?userId=" + userId).body().contains("\"percentageComplete\":100"));
  }

  private static String contributionJson(String userId, int amount) {
    return "{\"userId\":\"" + userId + "\",\"amount\":" + amount + "}";
  }

  @Test
  void TC_GROUP_007_creates_a_group_and_reports_member_deposits() throws Exception {
    String memberId = "member-" + UUID.randomUUID();
    ApiResponse created = api.post("/api/groups/create",
        "{\"groupName\":\"JUnit group\",\"members\":[\"" + memberId + "\"],\"targetAmount\":500}");
    assertEquals(200, created.status());
    String groupId = jsonString(created.body(), "groupId");

    ApiResponse deposit = api.post("/api/groups/" + groupId + "/deposit",
        "{\"memberId\":\"" + memberId + "\",\"amount\":125}");
    assertTrue(deposit.body().contains("\"success\":true"));

    ApiResponse report = api.get("/api/groups/" + groupId + "/report");
    assertTrue(report.body().contains("Target: 500 USD"));
    assertTrue(report.body().contains("Current: 125 USD"));
    assertTrue(report.body().contains(memberId + ": 125 USD"));
  }

  @Test
  void TC_BILL_004_pays_a_bill_once_for_its_owner() throws Exception {
    String userId = "bill-" + UUID.randomUUID();
    ApiResponse created = api.post("/api/bills",
        "{\"userId\":\"" + userId + "\",\"provider\":\"Electricity\",\"accountRef\":\"acct-1\",\"amount\":75,\"dueAt\":\"2099-12-31T00:00:00.000Z\",\"recurring\":false}");
    assertEquals(201, created.status());
    String billId = jsonString(created.body(), "billId");

    ApiResponse paid = api.post("/api/bills/" + billId + "/pay", "{\"userId\":\"" + userId + "\"}");
    assertEquals(200, paid.status());
    assertTrue(paid.body().contains("\"status\":\"Paid\""));

    ApiResponse repeated = api.post("/api/bills/" + billId + "/pay", "{\"userId\":\"" + userId + "\"}");
    assertEquals(404, repeated.status());
  }

  @Test
  void TC_PAY_005_schedules_and_cancels_a_recurring_payment() throws Exception {
    String userId = "payment-" + UUID.randomUUID();
    ApiResponse scheduled = api.post("/api/payments/recurring",
        "{\"userId\":\"" + userId + "\",\"methodId\":\"method-1\",\"amount\":25,\"merchantId\":\"merchant-1\",\"frequency\":\"monthly\",\"nextRunAt\":\"2099-12-31T00:00:00.000Z\"}");
    assertEquals(201, scheduled.status());
    String paymentId = jsonString(scheduled.body(), "paymentId");

    ApiResponse recurring = api.get("/api/payments/" + userId + "/recurring");
    assertTrue(recurring.body().contains(paymentId));

    ApiResponse cancellation = api.delete("/api/payments/recurring/" + paymentId + "?userId=" + userId);
    assertEquals(200, cancellation.status());
    assertTrue(cancellation.body().contains("\"success\":true"));
    ApiResponse repeated = api.delete("/api/payments/recurring/" + paymentId + "?userId=" + userId);
    assertEquals(404, repeated.status());
    ApiResponse cancelled = api.get("/api/payments/" + userId);
    assertTrue(cancelled.body().contains("\"state\":\"Cancelled\""));
  }

  @Test
  void TC_PAY_006_processes_and_refunds_the_diagram_payment_only_once() throws Exception {
    String userId = "U-7-" + UUID.randomUUID();
    String payment = "{\"userId\":\"" + userId + "\",\"methodId\":\"method-1\",\"amount\":500,\"merchantId\":\"merchant-1\"}";
    ApiResponse processed = api.post("/api/payments/process", payment);
    assertEquals(200, processed.status());
    assertTrue(processed.body().contains("\"success\":true"));
    ApiResponse payments = api.get("/api/payments/" + userId);
    assertTrue(payments.body().contains("\"state\":\"Completed\""));
    String paymentId = jsonString(payments.body(), "paymentId");
    String refund = "{\"userId\":\"" + userId + "\",\"transactionId\":\"" + paymentId + "\",\"amount\":500,\"reason\":\"duplicate order\"}";
    assertTrue(api.post("/api/payments/refund", refund.replace("\"amount\":500", "\"amount\":499")).body().contains("\"success\":false"));
    assertTrue(api.post("/api/payments/refund", refund.replace(userId, "another-user")).body().contains("\"success\":false"));
    assertEquals(404, api.delete("/api/payments/recurring/" + paymentId + "?userId=" + userId).status());
    assertTrue(api.get("/api/payments/" + userId).body().contains("\"state\":\"Completed\""));
    assertTrue(api.post("/api/payments/refund", refund).body().contains("\"success\":true"));
    assertTrue(api.get("/api/payments/" + userId).body().contains("\"state\":\"Refunded\""));
    assertTrue(api.post("/api/payments/refund", refund).body().contains("\"success\":false"));
  }

  @Test
  void TC_REPORT_009_generates_and_exports_a_pdf_report() throws Exception {
    String userId = "report-" + UUID.randomUUID();
    ApiResponse report = api.post("/api/reports/" + userId,
        "{\"reportType\":\"spending\",\"startDate\":\"2026-01-01\",\"endDate\":\"2026-12-31\"}");
    assertEquals(200, report.status());
    assertTrue(report.body().contains("\"success\":true"));

    ApiResponse pdf = api.get("/api/reports/" + userId + "/export/pdf?type=spending&startDate=2026-01-01&endDate=2026-12-31");
    assertEquals(200, pdf.status());
    assertTrue(pdf.body().startsWith("%PDF-1.4"));

    ApiResponse invalidRange = api.get("/api/reports/" + userId + "/export/pdf?startDate=2026-12-31&endDate=2026-01-01");
    assertEquals(400, invalidRange.status());
  }

  @Test
  void TC_NOTIFY_002_stores_alerts_and_preferences_per_user() throws Exception {
    String userId = "notification-" + UUID.randomUUID();
    ApiResponse alert = api.post("/api/notifications/alert",
        "{\"userId\":\"" + userId + "\",\"message\":\"JUnit notification\"}");
    assertTrue(alert.body().contains("\"success\":true"));

    ApiResponse preference = api.post("/api/notifications/preferences",
        "{\"userId\":\"" + userId + "\",\"preferenceType\":\"email\",\"isEnabled\":true}");
    assertTrue(preference.body().contains("\"success\":true"));

    assertTrue(api.get("/api/notifications/" + userId).body().contains("JUnit notification"));
    assertTrue(api.get("/api/notifications/" + userId + "/preferences").body().contains("\"email\":true"));
  }

  @Test
  void TC_FEATURE_001_returns_honest_provider_status_and_learning_content() throws Exception {
    ApiResponse offers = api.get("/api/offers");
    assertTrue(offers.body().contains("\"available\":false"));

    ApiResponse resources = api.get("/api/learning/resources");
    assertTrue(resources.body().contains("\"success\":true"));
    assertTrue(resources.body().contains("budget-basics"));
  }

  private static TestUser registerUser() throws Exception {
    String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    String username = "junit" + suffix;
    String email = username + "@example.test";
    String phone = "201" + String.format("%07d", Math.floorMod(UUID.randomUUID().hashCode(), 10_000_000));
    TestUser user = new TestUser(username, email, phone, "StrongPass1", "");
    ApiResponse response = api.post("/api/accounts/register", registrationJson(user));
    assertEquals(201, response.status());
    assertTrue(response.body().contains("\"email\":\"" + email + "\""));
    return new TestUser(username, email, phone, "StrongPass1", jsonString(response.body(), "userId"));
  }

  private static String registrationJson(TestUser user) {
    return "{\"username\":\"" + user.username() + "\",\"email\":\"" + user.email()
        + "\",\"password\":\"" + user.password() + "\",\"phoneNumber\":\"" + user.phone() + "\"}";
  }

  private static String jsonString(String json, String key) {
    Matcher matcher = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
    assertTrue(matcher.find(), "Expected string field " + key + " in " + json);
    return matcher.group(1);
  }

  private record TestUser(String username, String email, String phone, String password, String id) {}
}
