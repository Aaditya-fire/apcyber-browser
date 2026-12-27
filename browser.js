
// AP Cyber Remote Browser
function openBrowser() {
  const API = "https://my-backend-kfj9.onrender.com";

  const w = makeWindow("🌐 AP Cyber Browser", `
    <div class="browserbar">
      <button class="mode on" data-mode="quick">Quick browser</button>
      <button class="mode" data-mode="remote">Remote browser</button>
    </div>

    <div class="quick" style="display:flex;flex-direction:column;flex:1;min-height:0">
      <div class="tabs"></div>
      <div class="browserbar">
        <button data-act="back">←</button>
        <button data-act="reload">↻</button>
        <input class="field" data-el="address" placeholder="Search or enter a website">
        <button data-act="go">Go</button>
      </div>
      <div class="pages">
        <div class="startpage">
          <h2>AP Cyber Browser</h2>
          <p>Use Remote browser to open Google in a live browser.</p>
        </div>
      </div>
    </div>

    <div class="remote" hidden style="display:flex;flex-direction:column;flex:1;min-height:0">
      <div class="browserbar">
        <button data-act="start">Start remote browser</button>
        <button data-act="disconnect">Disconnect</button>
        <span class="muted" data-el="status">Not connected</span>
      </div>
      <div class="pages">
        <div class="startpage">
          <h2>Remote browser</h2>
          <p>Start a remote browser session to load real websites.</p>
        </div>
      </div>
    </div>
  `, {
    width: "950px",
    height: "620px",
    noPad: true
  });

  const $ = q => w.querySelector(q);
  const quick = $(".quick");
  const remote = $(".remote");
  const pages = quick.querySelector(".pages");
  const address = $('[data-el="address"]');
  const status = $('[data-el="status"]');

  let tabs = [];
  let current = null;
  let liveFrame = null;

  function newTab() {
    const view = document.createElement("div");
    view.className = "startpage";
    view.innerHTML = "<h2>New tab</h2><p>Enter a website above.</p>";

    const tab = {
      history: [],
      index: -1,
      view
    };

    pages.replaceChildren(view);
    tabs.push(tab);
    select(tab);
  }

  function select(tab) {
    current = tab;
    tabs.forEach(t => t.view.hidden = t !== tab);
    address.value = tab.history[tab.index] || "";
    drawTabs();
  }

  function drawTabs() {
    const bar = $(".tabs");
    bar.innerHTML = "";

    tabs.forEach(tab => {
      const button = document.createElement("button");
      button.className = "tab" + (tab === current ? " on" : "");
      button.textContent = tab.index < 0
        ? "New tab"
        : tab.history[tab.index];

      button.onclick = () => select(tab);
      bar.appendChild(button);
    });

    const add = document.createElement("button");
    add.className = "tab";
    add.textContent = "+";
    add.onclick = newTab;
    bar.appendChild(add);
  }

  function go() {
    const value = address.value.trim();
    if (!value) return;

    let url;

    try {
      url = /^https?:\/\//i.test(value)
        ? new URL(value).href
        : /^[^ ]+\.[a-z]{2,}/i.test(value)
          ? new URL("https://" + value).href
          : "https://www.google.com/search?q=" + encodeURIComponent(value);
    } catch {
      toast("Invalid address.");
      return;
    }

    current.history = current.history.slice(0, current.index + 1);
    current.history.push(url);
    current.index++;

    const frame = document.createElement("iframe");
    frame.title = "Quick browser";
    frame.style.cssText = "width:100%;height:100%;border:0;background:white";
    frame.sandbox = "allow-forms allow-scripts allow-same-origin allow-popups";
    frame.src = url;

    current.view.replaceWith(frame);
    current.view = frame;
    drawTabs();
  }

  async function startRemote() {
    const button = $('[data-act="start"]');
    button.disabled = true;
    status.textContent = "Starting remote browser...";

    try {
      const response = await fetch(API + "/browser/start", {
        method: "POST"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not start browser.");
      }

      if (!data.liveURL) {
        throw new Error("No Live URL was returned.");
      }

      const frame = document.createElement("iframe");
      frame.title = "AP Cyber Remote Browser";
      frame.allow = "autoplay; fullscreen; clipboard-read; clipboard-write";
      frame.referrerPolicy = "no-referrer";
      frame.style.cssText = "width:100%;height:100%;border:0;background:#111";
      frame.src = data.liveURL;

      remote.querySelector(".pages").replaceChildren(frame);
      liveFrame = frame;

      status.textContent = "Connected — temporary session";
    } catch (error) {
      status.textContent = "Connection failed";
      toast(error.message);
    } finally {
      button.disabled = false;
    }
  }

  async function disconnect() {
    if (liveFrame) {
      liveFrame.src = "about:blank";
      liveFrame = null;
    }

    remote.querySelector(".pages").innerHTML =
      "<div class='startpage'>Disconnected.</div>";

    status.textContent = "Disconnected";

    try {
      await fetch(API + "/browser/close", {
        method: "POST"
      });
    } catch {}
  }

  $('[data-act="go"]').onclick = go;
  $('[data-act="back"]').onclick = () => {
    if (current && current.index > 0) {
      current.index--;
      goToHistory();
    }
  };

  function goToHistory() {
    const url = current.history[current.index];
    const frame = document.createElement("iframe");
    frame.title = "Quick browser";
    frame.style.cssText = "width:100%;height:100%;border:0;background:white";
    frame.sandbox = "allow-forms allow-scripts allow-same-origin allow-popups";
    frame.src = url;
    current.view.replaceWith(frame);
    current.view = frame;
    address.value = url;
  }

  $('[data-act="reload"]').onclick = () => {
    if (current && current.view.tagName === "IFRAME") {
      current.view.src = current.view.src;
    }
  };

  $('[data-act="start"]').onclick = startRemote;
  $('[data-act="disconnect"]').onclick = disconnect;

  address.onkeydown = event => {
    if (event.key === "Enter") go();
  };

  w.querySelectorAll("[data-mode]").forEach(button => {
    button.onclick = () => {
      const isRemote = button.dataset.mode === "remote";
      quick.hidden = isRemote;
      remote.hidden = !isRemote;

      w.querySelectorAll("[data-mode]").forEach(b => {
        b.classList.toggle("on", b === button);
      });
    };
  });

  newTab();
}
