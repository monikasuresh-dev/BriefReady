interface ActionTab {
  id?: number;
  windowId?: number;
  url?: string;
  title?: string;
}

interface ChromeBackgroundApi {
  runtime?: {
    onInstalled?: {
      addListener: (cb: () => void) => void;
    };
    sendMessage?: (message: unknown) => Promise<unknown>;
  };
  action?: {
    onClicked?: {
      addListener: (cb: (tab: ActionTab) => void) => void;
    };
  };
  sidePanel?: {
    setPanelBehavior?: (options: { openPanelOnActionClick: boolean }) => Promise<void>;
    open?: (options: { windowId?: number; tabId?: number }) => Promise<void>;
  };
}

const chromeApi = (globalThis as unknown as { chrome?: ChromeBackgroundApi }).chrome;

// Disable openPanelOnActionClick so clicking the toolbar icon always fires
// chrome.action.onClicked — which reliably grants activeTab to the current tab
// before opening the side panel (working around Chromium's openPanelOnActionClick activeTab bug).
function ensureActionClickGrantsActiveTab(): void {
  void chromeApi?.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: false })?.catch(() => {});
}

ensureActionClickGrantsActiveTab();
chromeApi?.runtime?.onInstalled?.addListener(ensureActionClickGrantsActiveTab);

chromeApi?.action?.onClicked?.addListener((tab) => {
  // Call sidePanel.open synchronously inside the user-gesture callback.
  if (typeof tab.windowId === 'number') {
    void chromeApi.sidePanel
      ?.open?.({ windowId: tab.windowId })
      ?.catch(() => {
        if (typeof tab.id === 'number') {
          void chromeApi.sidePanel?.open?.({ tabId: tab.id })?.catch(() => {});
        }
      });
  } else if (typeof tab.id === 'number') {
    void chromeApi.sidePanel?.open?.({ tabId: tab.id })?.catch(() => {});
  }

  // Notify an already-open side panel that activeTab was just unlocked for this tab.
  void chromeApi.runtime
    ?.sendMessage?.({
      type: 'BRIEFREADY_TAB_UNLOCKED',
      tabId: tab.id,
      title: tab.title ?? '',
    })
    ?.catch(() => {});
});
