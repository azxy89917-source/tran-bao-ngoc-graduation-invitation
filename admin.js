const config = window.INVITATION_CONFIG;
const loginPanel = document.querySelector("#login-panel");
const dashboard = document.querySelector("#dashboard");
const loginFeedback = document.querySelector("#login-feedback");
const dashboardFeedback = document.querySelector("#dashboard-feedback");
const responsesBody = document.querySelector("#responses-body");
const emptyState = document.querySelector("#empty-state");
const clientReady = Boolean(config.supabaseUrl && config.supabaseAnonKey);
let supabase = null;
let responses = [];

function showLogin(message = "") {
  loginPanel.hidden = false;
  dashboard.hidden = true;
  loginFeedback.textContent = message;
}

function showDashboard() {
  loginPanel.hidden = true;
  dashboard.hidden = false;
}

function renderRows() {
  const search = document.querySelector("#search-input").value.trim().toLocaleLowerCase();
  const filter = document.querySelector("#attendance-filter").value;
  const visible = responses.filter((response) =>
    response.name.toLocaleLowerCase().includes(search)
    && (filter === "all" || response.attendance === filter));
  responsesBody.replaceChildren();
  visible.forEach((response) => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const statusCell = document.createElement("td");
    const messageCell = document.createElement("td");
    const timeCell = document.createElement("td");
    const status = document.createElement("span");
    nameCell.textContent = response.name;
    status.className = `status${response.attendance === "declined" ? " declined" : ""}`;
    status.textContent = response.attendance === "attending" ? "Sẽ tham dự" : "Không tham dự";
    statusCell.append(status);
    messageCell.textContent = response.message || "—";
    timeCell.textContent = new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(response.created_at));
    row.append(nameCell, statusCell, messageCell, timeCell);
    responsesBody.append(row);
  });
  emptyState.hidden = visible.length > 0;
}

function updateStats() {
  document.querySelector("#total-count").textContent = String(responses.length);
  document.querySelector("#attending-count").textContent =
    String(responses.filter((response) => response.attendance === "attending").length);
  document.querySelector("#declined-count").textContent =
    String(responses.filter((response) => response.attendance === "declined").length);
}

async function loadResponses() {
  if (!supabase) return;
  dashboardFeedback.textContent = "Đang tải phản hồi...";
  const { data, error } = await supabase
    .from("rsvps")
    .select("id, name, attendance, message, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    dashboardFeedback.textContent = "Không tải được dữ liệu. Kiểm tra tài khoản quản trị và quyền truy cập.";
    console.error("RSVP dashboard query failed:", error.message);
    return;
  }
  responses = data;
  updateStats();
  renderRows();
  dashboardFeedback.textContent = `${responses.length} phản hồi đã tải.`;
}

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) {
    loginFeedback.textContent = "Chưa cấu hình kết nối Supabase. Hãy xem README để thiết lập.";
    return;
  }
  const button = document.querySelector("#login-button");
  const formData = new FormData(event.currentTarget);
  button.disabled = true;
  loginFeedback.textContent = "Đang xác thực...";
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  button.disabled = false;
  if (error) {
    loginFeedback.textContent = "Đăng nhập không thành công. Hãy kiểm tra thông tin và quyền quản trị.";
    console.error("Admin sign-in failed:", error.message);
    return;
  }
  showDashboard();
  await loadResponses();
});

document.querySelector("#signout-button").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    dashboardFeedback.textContent = "Không thể đăng xuất. Hãy tải lại trang.";
    console.error("Admin sign-out failed:", error.message);
    return;
  }
  responses = [];
  showLogin();
});

document.querySelector("#refresh-button").addEventListener("click", loadResponses);
document.querySelector("#search-input").addEventListener("input", renderRows);
document.querySelector("#attendance-filter").addEventListener("change", renderRows);

async function restoreSession() {
  if (!clientReady) {
    showLogin("Chưa cấu hình kết nối Supabase. Hãy xem README để thiết lập.");
    return;
  }
  try {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  } catch (error) {
    showLogin("Không thể tải dịch vụ xác thực. Vui lòng thử lại sau.");
    console.error("Could not load the Supabase auth client:", error);
    return;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    showLogin("Không thể kiểm tra phiên đăng nhập. Tải lại trang để thử.");
    console.error("Admin session check failed:", error.message);
    return;
  }
  if (data.session) {
    showDashboard();
    await loadResponses();
  } else {
    showLogin();
  }
}

restoreSession();
