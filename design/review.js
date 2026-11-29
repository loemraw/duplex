// The bar at the top of every design page. It links the design pages to each other and
// switches between the candidates under review. It is a review tool: no view depends on
// it, and the views themselves hold only what the app will hold.
//
// A choice of candidate is kept in this browser and carried from page to page. It can also
// be given in the address, as in entries.html?type=georgia&density=compact&theme=dark.
(function () {
  var pages = [
    ["Design language", "index.html"],
    ["Entries", "views/entries.html"],
    ["A thread", "views/thread.html"],
    ["A card", "views/card.html"]
  ];
  var choices = {
    type: ["system", "helvetica", "georgia", "verdana"],
    density: ["roomy", "regular", "compact"],
    theme: ["auto", "light", "dark"]
  };
  var first = { type: "system", density: "regular", theme: "auto" };
  var root = document.documentElement;
  var arrival = performance.getEntriesByType("navigation")[0];
  // A choice in the address counts when the page is first opened, not when it is reloaded
  // or returned to: by then a later choice made in the bar must win.
  var opened = !arrival || arrival.type === "navigate";
  var asked = new URLSearchParams(opened ? location.search : "");
  var home = new URL(".", document.currentScript.src);

  function kept(name) {
    try {
      return localStorage.getItem("duplex-review-" + name);
    } catch (error) {
      return null;
    }
  }

  function keep(name, value) {
    try {
      localStorage.setItem("duplex-review-" + name, value);
    } catch (error) {
      // The choice then lasts for this page only.
    }
  }

  function current(name) {
    var given = asked.get(name);
    if (choices[name].indexOf(given) !== -1) {
      return given;
    }
    var value = kept(name);
    return choices[name].indexOf(value) === -1 ? first[name] : value;
  }

  function apply(name, value) {
    root.setAttribute("data-" + name, value);
  }

  // A folder's own address and its index page are the same place.
  function place(pathname) {
    return pathname.replace(/\/$/, "/index.html");
  }

  Object.keys(choices).forEach(function (name) {
    if (choices[name].indexOf(asked.get(name)) !== -1) {
      keep(name, asked.get(name));
    }
    apply(name, current(name));
  });

  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.createElement("aside");
    bar.className = "review";
    bar.setAttribute("aria-label", "Design pages and candidates under review");

    pages.forEach(function (page) {
      var link = document.createElement("a");
      var address = new URL(page[1], home);
      link.textContent = page[0];
      link.href = address.href;
      if (place(address.pathname) === place(location.pathname)) {
        link.setAttribute("aria-current", "page");
      }
      bar.appendChild(link);
    });

    Object.keys(choices).forEach(function (name) {
      var label = document.createElement("label");
      var select = document.createElement("select");
      label.textContent = name.charAt(0).toUpperCase() + name.slice(1);
      choices[name].forEach(function (value) {
        var option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        option.selected = value === current(name);
        select.appendChild(option);
      });
      select.addEventListener("change", function () {
        asked.delete(name);
        keep(name, select.value);
        apply(name, select.value);
      });
      label.appendChild(select);
      bar.appendChild(label);
    });

    document.body.insertBefore(bar, document.body.firstChild);
  });
})();
