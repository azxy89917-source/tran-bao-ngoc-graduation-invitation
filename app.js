const config = window.INVITATION_CONFIG;
const $ = (selector) => document.querySelector(selector);
const welcome = $("#welcome");
const site = $("#invitation-site");
const guestNameInput = $("#guest-name");
const rsvpFeedback = $("#rsvp-feedback");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let supabase = null;
let supabaseLoadError = false;

function setText(selector, value) {
  const element = $(selector);
  if (element && value) element.textContent = value;
}

function formatDate(dateString, options) {
  const dateOnly = String(dateString).slice(0, 10);
  return new Intl.DateTimeFormat("vi-VN", options).format(new Date(`${dateOnly}T12:00:00`));
}

function renderInvitation() {
  setText("#graduate-name", config.graduateName);
  setText("#signature-name", config.graduateName);
  setText("#contact-name", config.contactName || config.graduateName);
  setText("#class-year", config.classYear);
  setText("#graduate-bio", config.graduateBio);
  setText("#event-venue", config.venueName);
  setText("#event-short-address", config.venueAddress);
  setText("#venue-address", config.venueAddress);
  setText("#map-caption", config.venueName);
  setText("#welcome-date", formatDate(config.eventDate, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).replaceAll("/", "."));
  setText("#contact-email", config.contactEmail);
  setText("#contact-phone", config.contactPhone);
  setText("#footer-year", `© ${new Date(config.eventDate).getFullYear()}`);
  if (config.contactEmail) {
    $("#contact-email").href = `mailto:${config.contactEmail}`;
  } else {
    $("#contact-email").remove();
  }
  if (config.contactPhone) {
    $("#contact-phone").href = `tel:${config.contactPhone.replace(/[^\d+]/g, "")}`;
  } else {
    $("#contact-phone").remove();
  }
  $("#graduate-portrait").src = config.portraitUrl;
  $("#about-portrait").src = config.portraitUrl;

  const eventDate = new Date(config.eventDate);
  const localStartTime = config.eventDate.match(/T(\d{2}:\d{2})/)?.[1] || "18:00";
  setText("#event-date", formatDate(config.eventDate, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }));
  setText("#event-weekday", formatDate(config.eventDate, { weekday: "long" }));
  const eventTime = config.eventEndTime
    ? `${localStartTime} — ${config.eventEndTime}`
    : localStartTime;
  setText("#event-time", eventTime);
  $("#card-details").innerHTML =
    `${formatDate(config.eventDate, { weekday: "long", day: "numeric", month: "long" })}<br>${eventTime} · ${escapeHtml(config.venueName)}`;
  setText("#rsvp-deadline", formatDate(config.rsvpDeadline, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).toUpperCase());
  $("#maps-link").href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(config.venueAddress)}`;
  $("#venue-map").src = `https://maps.google.com/maps?q=${encodeURIComponent(config.venueAddress)}&output=embed`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function enterInvitation(name) {
  const guestName = name.trim();
  if (!guestName) {
    guestNameInput.focus();
    return;
  }
  $("#guest-greeting").textContent = `${guestName},`;
  $("#rsvp-name").value = guestName;
  sessionStorage.setItem("invitationGuestName", guestName);
  welcome.classList.add("is-opening");
  window.setTimeout(() => {
    welcome.hidden = true;
    site.hidden = false;
    document.body.classList.add("invitation-open");
    observeReveals();
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }, reducedMotion ? 0 : 1100);
}

function observeReveals() {
  const items = document.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window) || reducedMotion) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.13 });
  items.forEach((item) => observer.observe(item));
}

function animateDecorations() {
  if (reducedMotion) return;
  const petals = $(".petal-layer");
  const sparkles = $(".sparkle-layer");
  for (let index = 0; index < 12; index += 1) {
    const petal = document.createElement("span");
    petal.className = "petal";
    petal.style.setProperty("--left", `${Math.random() * 100}%`);
    petal.style.setProperty("--delay", `${Math.random() * -24}s`);
    petal.style.setProperty("--duration", `${18 + Math.random() * 15}s`);
    petals.append(petal);
  }
  for (let index = 0; index < 22; index += 1) {
    const sparkle = document.createElement("span");
    sparkle.className = "sparkle";
    sparkle.style.setProperty("--left", `${Math.random() * 100}%`);
    sparkle.style.setProperty("--top", `${Math.random() * 100}%`);
    sparkle.style.setProperty("--delay", `${Math.random() * 5}s`);
    sparkles.append(sparkle);
  }
}

function updateCountdown() {
  const remaining = new Date(config.eventDate).getTime() - Date.now();
  const seconds = Math.max(0, Math.floor(remaining / 1000));
  const values = {
    "#count-days": Math.floor(seconds / 86400),
    "#count-hours": Math.floor((seconds % 86400) / 3600),
    "#count-minutes": Math.floor((seconds % 3600) / 60),
    "#count-seconds": seconds % 60,
  };
  Object.entries(values).forEach(([selector, value]) => {
    setText(selector, String(value).padStart(2, "0"));
  });
}

async function connectSupabase() {
  if (config.supabaseUrl && config.supabaseAnonKey) {
    try {
      const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
      supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
    } catch (error) {
      supabaseLoadError = true;
      console.error("Could not load the RSVP service client:", error);
    }
  }
}

async function submitRsvp(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const response = {
    name: String(formData.get("name") || "").trim(),
    attendance: formData.get("attendance"),
    message: String(formData.get("message") || "").trim(),
  };
  if (!supabase) {
    rsvpFeedback.textContent = supabaseLoadError
      ? "Không thể kết nối dịch vụ RSVP. Vui lòng thử lại sau."
      : "RSVP chưa được bật. Vui lòng liên hệ chủ buổi tiệc để xác nhận.";
    rsvpFeedback.classList.add("is-error");
    return;
  }
  submitButton.disabled = true;
  rsvpFeedback.textContent = "Đang gửi lời hồi đáp...";
  rsvpFeedback.classList.remove("is-error");
  const { error } = await supabase.from("rsvps").insert(response);
  submitButton.disabled = false;
  if (error) {
    rsvpFeedback.textContent = "Chưa gửi được hồi đáp. Vui lòng thử lại sau.";
    rsvpFeedback.classList.add("is-error");
    console.error("RSVP submission failed:", error.message);
    return;
  }
  form.reset();
  rsvpFeedback.textContent = "Cảm ơn bạn đã hồi đáp. Hẹn gặp bạn trong khu vườn!";
}

function showInvitationIfReturning() {
  const savedName = sessionStorage.getItem("invitationGuestName");
  if (savedName) enterInvitation(savedName);
}

$("#guest-form").addEventListener("submit", (event) => {
  event.preventDefault();
  enterInvitation(guestNameInput.value);
});
$("#rsvp-form").addEventListener("submit", submitRsvp);

renderInvitation();
animateDecorations();
updateCountdown();
window.setInterval(updateCountdown, 1000);
connectSupabase().then(showInvitationIfReturning);
