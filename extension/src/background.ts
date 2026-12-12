chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'analyse',
    title: 'Analyse with BriefReady',
    contexts: ['selection'],
  })
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'analyse' || !tab) return
  chrome.sidePanel.open({ windowId: tab.windowId })
  chrome.storage.session.set({ text: info.selectionText, url: info.pageUrl })
})