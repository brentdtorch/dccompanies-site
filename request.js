/* DC Companies — /request lead intake (dccompanies.net/request) */
(function () {
  "use strict";
  var LEADS = "https://dc-marketing-crm.apps.grok.bot/api/leads";
  var form = document.getElementById("request-form");
  if (!form) return;

  var email = form.elements.email;
  var phone = form.elements.Phone;
  var unit = form.elements.Unit;
  var hint = document.getElementById("contact-hint");
  var banner = document.getElementById("request-banner");
  var submitBtn = form.querySelector('button[type="submit"]');
  var params = new URLSearchParams(window.location.search);
  var slugs = {
    app: "Custom Application Development",
    pm: "Project Management & Project Controls",
    supply: "Industrial Small Tool & Consumable Drop shipping",
    ai: "AI Business Solutions",
    mv: "MV Sales - Company Race Team",
    "MV Sales": "MV Sales - Company Race Team",
    other: "Other"
  };
  var preset = params.get("unit");
  if (preset && unit) {
    var mapped = slugs[preset] || preset;
    for (var i = 0; i < unit.options.length; i++) {
      if (unit.options[i].value === mapped || unit.options[i].text === mapped) {
        unit.selectedIndex = i;
        break;
      }
    }
  }
  var item = params.get("item");
  var details = form.elements.Details;
  if (item) {
    var itemField = document.createElement("input");
    itemField.type = "hidden";
    itemField.name = "Item";
    itemField.value = item;
    form.appendChild(itemField);
    if (details && details.value.replace(/\s/g, "") === "") {
      details.value = "Inquiry about: " + item;
    }
  }

  function showBanner(kind, html) {
    if (!banner) return;
    banner.className = "form-banner is-on " + kind;
    banner.hidden = false;
    banner.innerHTML = html;
    banner.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function trim(el) {
    return el && el.value ? String(el.value).trim() : "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var hasEmail = email.value.replace(/\s/g, "") !== "";
    var hasPhone = phone.value.replace(/\s/g, "") !== "";
    if (!hasEmail && !hasPhone) {
      if (hint) {
        hint.classList.add("error");
        hint.textContent = "Add an email or a phone number so we can reply.";
      }
      email.focus();
      return;
    }
    if (hint) {
      hint.classList.remove("error");
      hint.textContent = "Email or phone — we need at least one so we can reply.";
    }

    function markSent() {
      showBanner(
        "ok",
        "Thanks — we received your request. We'll reply from <a href=\"mailto:brent@dccompanies.net\">brent@dccompanies.net</a>."
      );
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Request sent";
      }
    }

    var honey = form.elements._honey;
    if (honey && String(honey.value || "").trim() !== "") {
      markSent();
      return;
    }

    var unitValue = trim(unit);
    var itemValue = item || trim(form.elements.Item);
    var payload = {
      source: "request",
      business_unit: unitValue,
      unit: unitValue,
      name: trim(form.elements.Name),
      contact_name: trim(form.elements.Name),
      email: trim(email),
      phone: trim(phone),
      location: trim(form.elements.Location),
      timeline: trim(form.elements.Timeline),
      details: trim(details),
      summary: trim(details),
      item: itemValue,
      page_url: window.location.href.split("#")[0],
      timestamp: new Date().toISOString()
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
    }

    fetch(LEADS, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      markSent();
    }).catch(function () {
      showBanner(
        "err",
        "We couldn't reach the request desk just now — the CRM may still be private. Email <a href=\"mailto:brent@dccompanies.net\">brent@dccompanies.net</a> or try again in a moment."
      );
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Request services";
      }
    });
  });
})();
