document.getElementById('save').addEventListener('click', async () => {
  const apiUrl = document.getElementById('apiUrl').value.trim();
  const token = document.getElementById('token').value.trim();
  if (!apiUrl || !token) {
    alert('Please enter both API URL and token.');
    return;
  }
  await chrome.storage.local.set({ apiUrl, token });
  alert('Saved.');
});

chrome.storage.local.get(['apiUrl', 'token']).then(({ apiUrl = '', token = '' }) => {
  document.getElementById('apiUrl').value = apiUrl;
  document.getElementById('token').value = token;
});
