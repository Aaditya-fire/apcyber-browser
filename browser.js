
// AP Cyber Remote Browser — Full Screen Edition
function openBrowser() {
  const API = "https://my-backend-kfj9.onrender.com";

  const w = makeWindow("🌐 AP Cyber Browser", `
    <div class="browserbar">
      <button class="mode on" data-mode="quick">Quick browser</button>
      <button class="mode" data-mode="remote">Remote browser</button>
    </div>

    <div class="quick ap-browser-panel" style="display:flex;flex-direction:column;flex:1;min-height:0">
      <div class="tabs"></div>
      <div class="browserbar">
        <button data-act="back">←</button>
        <button data-act="reload">↻</button>
        <input class="field" data-el="address" placeholder="Search or enter a website">
        <button data-act="go">Go</button>
        <button data-act="quick-fullscreen" title="Full screen">⛶</button>
      </div>
      <div class="pages" style="flex:1;min-height:0;position:relative;overflow:hidden">
        <div class="startpage">
          <h2>AP Cyber Browser</h2>
          <p>Use Remote browser to open websites.</p>
        </div>
      </div>
    </div>

    <div class="remote ap-browser-panel" hidden style="display:flex;flex-direction:column;flex:1;min-height:0">
      <div class="browserbar">
        <button data-act="start">Start remote browser</button>
        <button data-act="disconnect">Disconnect</button>
        <button data-act="remote-fullscreen" title="Full screen">⛶ Full screen</button>
        <span class="muted" data-el="status">Not connected</span>
      </div>
      <div class="pages" style="flex:1;min-height:0;position:relative;overflow:hidden">
        <div class="startpage">
          <h2>Remote browser</h2>
          <p>Start a remote browser session to load real websites.</p>
        </div>
      </div>
    </div>
  `, {
    width: "min(1200px, 96vw)",
    height: "min(850px, 92vh)",
    noPad: true
  });

  // Full-screen styling
  if (!document.getElementById("ap-browser-fullscreen-style")) {
    const style = document.createElement("style");
    style.id = "ap-browser-fullscreen-style";
    style.textContent = `
      .ap-browser-panel:fullscreen {
        width: 100vw !important;
        height: 100vh !important;
        max-width: none !important;
        max-height: none !important;
        background: #10131c !important;
        padding: 8px !important;
        box-sizing: border-box !important;
      }

      .ap-browser-panel:fullscreen .pages {
        flex: 1 !important;
        min-height: 0 !important;
      }

      .ap-browser-panel .pages iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
        background: #111;
      }

      .ap-browser-panel:fullscreen .browserbar {
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(style);
  }

  const $ = q => w.querySelector(q);
  const quick = $(".quick");
  const remote = $(".remote");
  const pages = quick.querySelector(".pages");
  const address = $('[data-el="address"]');
  const status = $('[data-el="status"]');

  let tabs = [];
  let current = null;
  let liveFrame = null;

  async function toggleFullscreen(panel, button) {
    try {
      if (document.fullscreenElement === panel) {
        await document.exitFullscreen();
      } else {
        await panel.requestFullscreen();
      }
    } catch (error) {
      toast("Full screen is not available in this browser.");
    }
  }

  const quickFullscreen = $('[data-act="quick-fullscreen"]');
  const remoteFullscreen = $('[data-act="remote-fullscreen"]');

  quickFullscreen.onclick = () => toggleFullscreen(quick, quickFullscreen);
  remoteFullscreen.onclick = () => toggleFullscreen(remote, remoteFullscreen);

  document.addEventListener("fullscreenchange", () => {
    quickFullscreen.textContent =
      document.fullscreenElement === quick ? "⛶ Exit" : "⛶";

    remoteFullscreen.textContent =
      document.fullscreenElement === remote
        ? "⛶ Exit full screen"
        : "⛶ Full screen";
  });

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

  function showQuickPage(url) {
    const frame = document.createElement("iframe");
    frame.title = "Quick browser";
    frame.style.cssText = "width:100%;height:100%;border:0;background:white";
    frame.sandbox = "allow-forms allow-scripts allow-same-origin allow-popups";
    frame.src = url;

    current.view.replaceWith(frame);
    current.view = frame;
    drawTabs();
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

    showQuickPage(url);
  }

  function goToHistory() {
    const url = current.history[current.index];
    showQuickPage(url);
    address.value = url;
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
      frame.allowFullscreen = true;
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
