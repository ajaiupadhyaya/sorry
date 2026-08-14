(function() {
  function extractProfile() {
    const url = window.location.href;
    const match = url.match(/linkedin\.com\/in\/([^/?]+)/);
    const profileSlug = match ? match[1] : null;
    const linkedinUrl = profileSlug ? `https://www.linkedin.com/in/${profileSlug}` : url;

    const nameEl = document.querySelector('.text-heading-xlarge') || document.querySelector('h1');
    const fullName = nameEl ? nameEl.innerText.trim() : '';

    const headlineEl = document.querySelector('.text-body-medium.break-words');
    const position = headlineEl ? headlineEl.innerText.trim() : '';

    return { fullName, position, linkedinUrl, companyName: '' };
  }

  function addButton() {
    if (document.getElementById('outreach-dash-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'outreach-dash-btn';
    btn.textContent = 'Add to Outreach Dashboard';
    btn.className = 'outreach-dash-btn';

    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Adding…';
      const { apiUrl, token } = await chrome.storage.local.get(['apiUrl', 'token']);
      if (!apiUrl || !token) {
        alert('Configure the extension: click the extension icon and set API URL + token.');
        btn.disabled = false;
        btn.textContent = 'Add to Outreach Dashboard';
        return;
      }

      const { fullName, position, linkedinUrl, companyName } = extractProfile();
      let company = companyName;
      if (!company) {
        const orgEl = document.querySelector('.experience-item__subtitle');
        company = orgEl ? orgEl.innerText.trim() : 'Unknown Company';
      }

      try {
        const res = await fetch(`${apiUrl.replace(/\/$/, '')}/api/prospects`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            full_name: fullName || undefined,
            position: position || undefined,
            company_name: company,
            linkedin_url: linkedinUrl,
            status: 'prospects',
            custom_tags: [],
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || res.statusText);
        }
        btn.textContent = 'Added ✓';
      } catch (e) {
        alert('Error: ' + e.message);
        btn.textContent = 'Add to Outreach Dashboard';
      }
      btn.disabled = false;
    });

    const container = document.querySelector('.pv-top-card-v2-ctas') ||
      document.querySelector('.pv-top-card-v3 .flex') ||
      document.querySelector('.pv-text-details__left-panel');
    if (container) {
      container.appendChild(btn);
    }
  }

  const obs = new MutationObserver(() => addButton());
  obs.observe(document.body, { childList: true, subtree: true });
  addButton();
})();
