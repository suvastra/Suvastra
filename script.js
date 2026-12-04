(function () {
  var UPI_ID = "paytm.s4mij9b@pty";
  var PAYEE = "Suvastra";
  var WHATSAPP = "918072878148";
  var KEY = "suvastra-cart-v2";

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }

  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return n.toLocaleString("en-IN"); };

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function total() {
    return cart.reduce(function (t, i) { return t + i.price * i.qty; }, 0);
  }

  function render() {
    var count = cart.reduce(function (t, i) { return t + i.qty; }, 0);
    $("cart-count").textContent = count;
    $("cart-empty").hidden = cart.length > 0;
    $("cart-body").hidden = cart.length === 0;

    var list = $("cart-items");
    list.innerHTML = "";
    cart.forEach(function (item, idx) {
      var li = document.createElement("li");
      var label = document.createElement("span");
      label.textContent = item.name + " × " + item.qty + " — ₹" + money(item.price * item.qty);
      var controls = document.createElement("span");

      var minus = document.createElement("button");
      minus.type = "button"; minus.textContent = "−";
      minus.setAttribute("aria-label", "Remove one " + item.name);
      minus.onclick = function () { change(idx, -1); };

      var plus = document.createElement("button");
      plus.type = "button"; plus.textContent = "+";
      plus.setAttribute("aria-label", "Add one more " + item.name);
      plus.onclick = function () { change(idx, 1); };

      var remove = document.createElement("button");
      remove.type = "button"; remove.textContent = "Remove";
      remove.onclick = function () { cart.splice(idx, 1); save(); render(); };

      controls.appendChild(minus);
      controls.appendChild(document.createTextNode(" "));
      controls.appendChild(plus);
      controls.appendChild(document.createTextNode(" "));
      controls.appendChild(remove);
      li.appendChild(label);
      li.appendChild(controls);
      list.appendChild(li);
    });

    var t = total();
    $("cart-total").textContent = money(t);
    $("pay-amount").textContent = money(t);

    var upi = "upi://pay?pa=" + encodeURIComponent(UPI_ID) +
      "&pn=" + encodeURIComponent(PAYEE) +
      "&am=" + t.toFixed(2) +
      "&cu=INR&tn=" + encodeURIComponent("Suvastra order");
    $("upi-link").setAttribute("href", upi);
  }

  function change(idx, d) {
    if (d > 0 && cart[idx].stock && cart[idx].qty >= cart[idx].stock) { toast("Only " + cart[idx].stock + " available"); return; }
    cart[idx].qty += d;
    if (cart[idx].qty < 1) cart.splice(idx, 1);
    save(); render();
  }

  var toastTimer;
  function toast(text) {
    var t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  // stock = how many you have (0 or missing means no limit)
  function add(name, price, stock) {
    var found = cart.filter(function (i) { return i.name === name; })[0];
    if (found) {
      if (found.stock && found.qty >= found.stock) { toast("Only " + found.stock + " available"); return false; }
      found.qty += 1;
    } else {
      cart.push({ name: name, price: price, qty: 1, stock: stock || 0 });
    }
    save(); render();
    return true;
  }

  document.querySelectorAll("[data-add]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var ok = add(btn.dataset.name, Number(btn.dataset.price), Number(btn.dataset.stock) || 0);
      if (btn.hasAttribute("data-buy")) { if (ok || cart.length) location.hash = "cart"; return; }
      if (ok) toast("Added to your cart");
    });
  });

  $("clear-cart").addEventListener("click", function () {
    cart = []; save(); render();
    $("send-status").hidden = true;
  });

  $("send-order").addEventListener("click", function () {
    var form = $("order-form");
    if (!cart.length) return;
    if (!form.reportValidity()) return;

    var ref = "SV-" + Date.now().toString(36).slice(-5).toUpperCase();
    var utr = $("c-utr").value.trim();

    var lines = ["Hi Suvastra, I've placed an order and paid by UPI.", "", "*Order " + ref + "*"];
    cart.forEach(function (i) {
      lines.push("• " + i.name + " × " + i.qty + " = ₹" + money(i.price * i.qty));
    });
    lines.push("", "*Total paid: ₹" + money(total()) + "*", "Paid to: " + UPI_ID);
    if (utr) lines.push("UPI transaction ID: " + utr);
    lines.push("",
      "*Delivery details*",
      "Name: " + $("c-name").value.trim(),
      "Phone: " + $("c-phone").value.trim(),
      "Address: " + $("c-address").value.trim(), "",
      "I'm attaching my payment screenshot. Please confirm my order.");

    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");

    var s = $("send-status");
    s.textContent = "Order " + ref + ": WhatsApp should have opened with your order. Attach your payment screenshot and press send. If it did not open, tap the button again.";
    s.hidden = false;
  });

  // Photo galleries: any <div class="gallery" data-images="a.jpg,b.jpg" data-alt="...">
  // Images that fail to load are skipped; if none load, the colour swatch inside stays.
  document.querySelectorAll(".gallery").forEach(function (g) {
    var urls = (g.dataset.images || "").split(",").map(function (u) { return u.trim(); }).filter(Boolean);
    var alt = g.dataset.alt || "Saree photo";
    if (!urls.length) return;

    var loaded = [];
    var pending = urls.length;
    urls.forEach(function (u, i) {
      var im = new Image();
      im.onload = function () { loaded[i] = u; finish(); };
      im.onerror = function () { finish(); };
      im.src = u;
    });

    function finish() {
      pending -= 1;
      if (pending === 0) build(loaded.filter(Boolean));
    }

    function build(list) {
      if (!list.length) return;
      var index = 0;
      g.innerHTML = "";

      var stage = document.createElement("div");
      stage.className = "gallery-stage";
      var main = document.createElement("img");
      main.className = "photo";
      stage.appendChild(main);
      g.appendChild(stage);

      var thumbButtons = [];

      function show(i) {
        index = (i + list.length) % list.length;
        main.src = list[index];
        main.alt = alt + " (photo " + (index + 1) + " of " + list.length + ")";
        thumbButtons.forEach(function (b, j) {
          b.setAttribute("aria-current", j === index ? "true" : "false");
        });
      }

      if (list.length > 1) {
        var prev = document.createElement("button");
        prev.type = "button"; prev.className = "gallery-nav gallery-prev";
        prev.textContent = "‹"; prev.setAttribute("aria-label", "Previous photo");
        prev.onclick = function () { show(index - 1); };
        var next = document.createElement("button");
        next.type = "button"; next.className = "gallery-nav gallery-next";
        next.textContent = "›"; next.setAttribute("aria-label", "Next photo");
        next.onclick = function () { show(index + 1); };
        stage.appendChild(prev);
        stage.appendChild(next);

        var thumbs = document.createElement("div");
        thumbs.className = "thumbs";
        list.forEach(function (u, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.setAttribute("aria-label", "Show photo " + (i + 1));
          var t = document.createElement("img");
          t.src = u; t.alt = "";
          b.appendChild(t);
          b.onclick = function () { show(i); };
          thumbs.appendChild(b);
          thumbButtons.push(b);
        });
        g.appendChild(thumbs);

        // swipe on touch screens
        var startX = null;
        stage.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener("touchend", function (e) {
          if (startX === null) return;
          var dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
          startX = null;
        });
      }
      show(0);
    }
  });

    // ---- Range filter ----
  var chips = document.querySelectorAll("[data-filter]");
  var productCards = document.querySelectorAll(".product");

  function countIn(key) {
    var n = 0;
    productCards.forEach(function (p) { if (key === "all" || p.dataset.range === key) n++; });
    return n;
  }

  chips.forEach(function (c) {
    c.textContent = c.dataset.label + " (" + countIn(c.dataset.filter) + ")";
    c.addEventListener("click", function () { setRange(c.dataset.filter); });
  });

  function setRange(key) {
    var label = "this range";
    chips.forEach(function (c) {
      var on = c.dataset.filter === key;
      c.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) label = c.dataset.label;
    });
    var shown = 0;
    productCards.forEach(function (p) {
      var ok = key === "all" || p.dataset.range === key;
      p.hidden = !ok;
      if (ok) shown++;
    });
    $("range-empty").hidden = shown > 0;
    if (shown === 0) {
      $("range-empty-name").textContent = label;
      $("range-empty-link").href = "https://wa.me/" + WHATSAPP + "?text=" +
        encodeURIComponent("Hi Suvastra, please share your " + label + " sarees.");
    }
  }

  // Cards in "Our range" jump to the shop with that range selected
  document.querySelectorAll("[data-range-link]").forEach(function (a) {
    a.addEventListener("click", function () { setRange(a.dataset.rangeLink); });
  });

  render();
})();
