// Small, dependency-free behaviour: mobile menu, header border, reveal on scroll, inquiry form.
(function () {
  var doc = document.documentElement;
  doc.classList.remove("no-js");

  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
        toggle.focus();
      }
    });
  }

  // Header border once the page scrolls
  var header = document.querySelector(".site-header");
  var onScroll = function () { header && header.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal on scroll
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Inquiry form: builds an email in the visitor's own mail app. Nothing is sent to or stored on this site.
  var form = document.getElementById("inquiry");
  if (!form) return;
  var errorBox = form.querySelector(".form-error");
  var fallback = form.querySelector(".form-fallback");
  var lastBody = "";

  function field(name) { return form.elements[name]; }
  function clean(v) { return String(v || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim(); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var problems = [];
    ["name", "email", "service", "message"].forEach(function (n) {
      var el = field(n);
      var ok = el.checkValidity() && clean(el.value) !== "";
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok) problems.push(el);
    });
    if (problems.length) {
      errorBox.textContent = "Please fill in your name, a valid email, what you need, and a few project details.";
      errorBox.hidden = false;
      problems[0].focus();
      return;
    }
    errorBox.hidden = true;

    var v = {};
    ["name", "email", "company", "service", "budget", "timeline", "message"].forEach(function (n) { v[n] = clean(field(n).value); });
    var subject = "Project inquiry: " + v.service + " (" + v.name + ")";
    lastBody = [
      "Name: " + v.name,
      "Email: " + v.email,
      "Company / website: " + (v.company || "-"),
      "Service: " + v.service,
      "Budget: " + (v.budget || "Not sure yet"),
      "Timeline: " + (v.timeline || "Flexible"),
      "",
      "Project details:",
      v.message,
    ].join("\n");

    var to = form.getAttribute("action").replace(/^mailto:/, "");
    window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lastBody);
    fallback.hidden = false;
  });

  var copyBtn = form.querySelector("[data-copy]");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      if (!lastBody) return;
      var done = function () { copyBtn.textContent = "Copied"; setTimeout(function () { copyBtn.textContent = "Copy message"; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(lastBody).then(done);
      else { var t = document.createElement("textarea"); t.value = lastBody; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); done(); }
    });
  }
})();
