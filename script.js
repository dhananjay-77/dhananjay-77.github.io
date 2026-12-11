(() => {
  const root = document.documentElement;
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const toggle = document.querySelector('.theme-toggle');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : preference.matches;
  const updateThemeButton = () => toggle.setAttribute('aria-pressed', String(isDark()));

  if (toggle) {
    updateThemeButton();
    toggle.dataset.ready = '';
    preference.addEventListener('change', updateThemeButton);
    toggle.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try {
        localStorage.setItem('dhananjay-theme', root.dataset.theme);
      } catch {
        // The current page still uses the selected theme.
      }
      updateThemeButton();
    });
  }

  const print = document.querySelector('#print-resume');
  if (print) {
    print.hidden = false;
    print.addEventListener('click', () => window.print());
  }

  const header = document.querySelector('.masthead');
  if (!header) return;

  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');
  const links = [...nav.querySelectorAll('a')];
  const backTop = document.querySelector('.floating-top');
  const sections = links.map(link => document.querySelector(link.hash));
  const mobile = matchMedia('(max-width: 880px)');
  const setMenu = open => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  const updateMenu = () => {
    menu.hidden = !mobile.matches;
    setMenu(false);
  };
  updateMenu();
  mobile.addEventListener('change', updateMenu);
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
    setMenu(false);
    menu.focus();
  });
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !mobile.matches) return;
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    setMenu(false);
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });

  const progress = document.querySelector('.scroll-progress');
  let frame = 0;
  let active = -1;
  const updateScroll = () => {
    frame = 0;
    const y = window.scrollY;
    const available = root.scrollHeight - window.innerHeight;
    const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= header.offsetHeight + 26);
    const index = available > 0 && y >= available - 2 ? links.length - 1 : Math.max(0, current);
    const completion = available > 0 ? Math.max(0, Math.min(1, y / available)) : 0;
    progress.style.setProperty('--progress', completion);
    const percent = String(Math.round(100 * completion));
    if (progress.getAttribute('aria-valuenow') !== percent) progress.setAttribute('aria-valuenow', percent);
    header.classList.toggle('is-scrolled', y > 10);
    backTop.hidden = y < 900 && document.activeElement !== backTop;
    if (index !== active) {
      links[active]?.removeAttribute('aria-current');
      links[index].setAttribute('aria-current', 'location');
      active = index;
    }
  };
  const scheduleScroll = () => {
    if (!frame) frame = requestAnimationFrame(updateScroll);
  };
  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll);
  new ResizeObserver(scheduleScroll).observe(document.body);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const roles = ['Web Developer', 'Data Analyst', 'Software Developer'];
  const designation = document.querySelector('.designation');
  let roleIndex = 0;
  let timer = 0;
  let heroVisible = true;
  const updateRotation = () => {
    clearInterval(timer);
    designation.classList.toggle('is-active', !motion.matches);
    if (motion.matches || document.hidden || !heroVisible) return;
    timer = setInterval(() => {
      roleIndex = (roleIndex + 1) % roles.length;
      designation.textContent = roles[roleIndex];
      designation.classList.add('is-changing');
    }, 3200);
  };
  designation.addEventListener('animationend', () => designation.classList.remove('is-changing'));
  motion.addEventListener('change', updateRotation);
  document.addEventListener('visibilitychange', updateRotation);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === sections[0]) {
          heroVisible = entry.isIntersecting;
          updateRotation();
        } else if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    observer.observe(sections[0]);
    document.querySelectorAll('.section-heading, .about .split, .entries article, .contact .split, .site-image, .info-card, .testimonial, .project, .editor')
      .forEach(element => observer.observe(element));
  }
  updateRotation();

  const filters = document.querySelector('.filters');
  const projects = [...document.querySelectorAll('[data-category]')];
  const filterStatus = document.querySelector('#filter-status');
  filters.hidden = false;
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;

    filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    let visible = 0;
    for (const project of projects) {
      const match = button.dataset.filter === 'all' || project.dataset.category.split(' ').includes(button.dataset.filter);
      project.classList.toggle('filter-enter', match && project.hidden);
      project.hidden = !match;
      visible += Number(match);
    }
    filterStatus.textContent = visible + (visible === 1 ? ' project shown.' : ' projects shown.');
  });


  // Shared dialog and navigation behavior.
  const toast = document.querySelector('#toast');
  const toastDelay = new WeakMap();
  const announce = (message, region = toast) => {
    clearTimeout(toastDelay.get(region));
    region.replaceChildren(document.createTextNode(message));
    if (region === toast) toastDelay.set(region, setTimeout(() => region.replaceChildren(), 4500));
  };
  const openDialog = (dialog, invoker) => {
    if (document.querySelector('dialog[open]')) return;
    setMenu(false);
    dialog.showModal();
    dialog.addEventListener('close', () => invoker?.focus(), { once: true });
  };
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });

  const goTo = target => {
    if (target.closest('[data-category][hidden]')) filters.querySelector('[data-filter="all"]').click();
    if (location.hash !== '#' + target.id) history.pushState(null, '', '#' + target.id);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  };
  const revealLinkedProject = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('[data-category][hidden]')) goTo(target);
  };
  addEventListener('hashchange', revealLinkedProject);

  // Case studies reuse the visible page content so descriptions have one source.
  const caseDialog = document.querySelector('.preview-dialog');
  const caseTitle = caseDialog.querySelector('h2');
  const caseContent = caseDialog.querySelector('#preview-content');
  for (const project of projects) {
    const trigger = project.querySelector('.case-trigger');
    const title = project.querySelector('h3').textContent;
    const screenshot = project.querySelector('.site-image img');
    const showCase = invoker => {
      caseTitle.textContent = title;
      const parts = [];
      if (screenshot) {
        const image = screenshot.cloneNode();
        image.loading = 'eager';
        const figure = document.createElement('figure');
        figure.className = 'case-screenshot';
        figure.append(image);
        parts.push(figure);
      }
      for (const selector of ['.eyebrow', '.project-overview', '.stack', '.case-body', '.project-actions a']) {
        const source = project.querySelector(selector);
        if (source) parts.push(source.cloneNode(true));
      }
      caseContent.replaceChildren(...parts);
      openDialog(caseDialog, invoker);
    };
    trigger.hidden = false;
    trigger.addEventListener('click', () => showCase(trigger));
    if (screenshot) {
      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'icon-button preview-trigger';
      zoom.textContent = '⤢';
      zoom.setAttribute('aria-label', 'Enlarge screenshot of ' + title);
      zoom.addEventListener('click', () => showCase(zoom));
      screenshot.parentElement.append(zoom);
    }
  }
  caseDialog.addEventListener('close', () => caseContent.replaceChildren());

  // Index the semantic page content. Highlight matches using text nodes.
  const searchButton = document.querySelector('#open-search');
  const searchDialog = document.querySelector('#search-dialog');
  const searchInput = document.querySelector('#search-input');
  const searchResults = document.querySelector('#search-results');
  const searchStatus = document.querySelector('#search-status');
  const searchSections = [...document.querySelectorAll('main > section[id]')];
  const cleanText = node => node.textContent.replace(/\s+/g, ' ').trim();
  const entries = [
    ...searchSections.map(target => {
      const title = target.id === 'top' ? 'Home · Dhananjay Shirse' : cleanText(target.querySelector('h2'));
      return { target, title, type: 'Section', text: target.dataset.search || '' };
    }),
    ...[...document.querySelectorAll('[data-search-item], .skills > div, .entries article')].map((target, index) => {
      target.id ||= 'portfolio-item-' + (index + 1);
      const heading = target.querySelector('h3, dt, figcaption strong');
      if (!heading) return null;
      const section = target.closest('section');
      const type = target.hasAttribute('data-category') ? 'Project' :
        { 'project-areas': 'Project area', services: 'Service', feedback: 'Feedback', skills: 'Skill', experience: 'Experience', activity: 'Milestone', education: 'Education', about: 'Developer profile' }[section.id] || 'Portfolio';
      return { target, title: cleanText(heading), type, text: cleanText(target) };
    }).filter(Boolean)
  ];
  for (const id of ['top', 'about', 'contact']) {
    const entry = entries.find(item => item.target.id === id);
    entry.text = cleanText(entry.target);
  }

  let matches = [];
  let selected = -1;
  const highlight = (text, tokens) => {
    const output = document.createDocumentFragment();
    const lower = text.toLowerCase();
    let start = 0;
    while (start < text.length) {
      const match = tokens.map(token => ({ token, index: lower.indexOf(token, start) }))
        .filter(item => item.index !== -1)
        .sort((a, b) => a.index - b.index || b.token.length - a.token.length)[0];
      if (!match) {
        output.append(text.slice(start));
        break;
      }
      output.append(text.slice(start, match.index));
      const mark = document.createElement('mark');
      start = match.index + match.token.length;
      mark.textContent = text.slice(match.index, start);
      output.append(mark);
    }
    return output;
  };
  const selectResult = (index, scroll = false) => {
    if (!matches.length) return;
    searchResults.children[selected]?.setAttribute('aria-selected', 'false');
    selected = (index + matches.length) % matches.length;
    const option = searchResults.children[selected];
    option.setAttribute('aria-selected', 'true');
    searchInput.setAttribute('aria-activedescendant', option.id);
    if (scroll) option.scrollIntoView({ block: 'nearest' });
  };
  const renderSearch = () => {
    const tokens = searchInput.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    matches = entries.map(entry => {
      const title = entry.title.toLowerCase();
      const text = (entry.title + ' ' + entry.type + ' ' + entry.text).toLowerCase();
      const score = tokens.every(token => text.includes(token)) ?
        tokens.reduce((sum, token) => sum + (title.includes(token) ? 2 : 0), 1) : 0;
      return { entry, score };
    }).filter(item => item.score).sort((a, b) => b.score - a.score).slice(0, 12).map(item => item.entry);
    const options = matches.map(({ title, type, text }, index) => {
      const option = document.createElement('li');
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.id = 'search-result-' + index;
      option.dataset.index = index;
      const label = document.createElement('strong');
      label.append(highlight(title, tokens));
      const category = document.createElement('span');
      category.className = 'result-type';
      category.textContent = type;
      option.append(label, category);
      const matchedToken = tokens.find(token => text.toLowerCase().includes(token));
      if (matchedToken && !tokens.some(token => title.toLowerCase().includes(token))) {
        const excerpt = document.createElement('small');
        const offset = text.toLowerCase().indexOf(matchedToken);
        const from = Math.max(0, offset - 38);
        const end = Math.min(text.length, offset + matchedToken.length + 60);
        excerpt.append(highlight((from ? '…' : '') + text.slice(from, end) + (end < text.length ? '…' : ''), tokens));
        option.append(excerpt);
      }
      return option;
    });
    searchResults.replaceChildren(...options);
    selected = -1;
    searchInput.removeAttribute('aria-activedescendant');
    searchInput.setAttribute('aria-expanded', String(Boolean(matches.length)));
    searchStatus.textContent = matches.length ? matches.length + ' results shown.' : 'No results found.';
    if (matches.length) selectResult(0);
  };
  const chooseResult = index => {
    const result = matches[index];
    if (!result) return;
    searchDialog.addEventListener('close', () => goTo(result.target), { once: true });
    searchDialog.close();
  };
  const showSearch = invoker => {
    if (document.querySelector('dialog[open]')) return;
    searchInput.value = '';
    renderSearch();
    openDialog(searchDialog, invoker);
  };
  searchButton.hidden = false;
  searchButton.addEventListener('click', () => showSearch(searchButton));
  addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || event.altKey) return;
    event.preventDefault();
    if (searchDialog.open) searchInput.focus();
    else showSearch(document.activeElement);
  });
  searchInput.addEventListener('input', renderSearch);
  searchInput.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter') chooseResult(selected);
    else selectResult(selected + (event.key === 'ArrowDown' ? 1 : -1), true);
  });
  searchResults.addEventListener('click', event => {
    const option = event.target.closest('[data-index]');
    if (option) chooseResult(Number(option.dataset.index));
  });

  // Clipboard, sharing and email drafts.
  const emailLink = document.querySelector('.email');
  const address = emailLink.textContent.trim();
  const copyText = async (text, message, region = toast) => {
    try {
      await navigator.clipboard.writeText(text);
      announce(message, region);
    } catch {
      const selectedText = document.createElement('textarea');
      const previous = document.activeElement;
      selectedText.value = text;
      selectedText.readOnly = true;
      selectedText.className = 'clipboard-fallback';
      (previous.closest('dialog[open]') || document.body).append(selectedText);
      selectedText.focus({ preventScroll: true });
      selectedText.select();
      if (document.execCommand('copy')) {
        selectedText.remove();
        previous.focus();
        announce(message, region);
      } else {
        selectedText.setAttribute('aria-label', 'Text to copy');
        selectedText.addEventListener('blur', () => selectedText.remove(), { once: true });
        announce('Use your device’s copy command to copy the selected text.', region);
      }
    }
  };
  const enable = (id, click) => {
    const button = document.getElementById(id);
    button.hidden = false;
    button.addEventListener('click', click);
  };
  enable('copy-email', () => copyText(address, 'Email address copied.', document.querySelector('#copy-status')));
  enable('copy-username', () => copyText(cleanText(document.querySelector('#username')), 'Username copied.'));
  enable('copy-code', () => copyText(document.querySelector('#developer-code').textContent.trim(), 'Developer code copied.'));
  enable('print-portfolio', () => window.print());
  const canonical = document.querySelector('link[rel="canonical"]').href;
  enable('share-portfolio', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: canonical });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    copyText(canonical, 'Portfolio link copied.');
  });

  const feedbackDialog = document.querySelector('#feedback-dialog');
  const feedbackLink = document.querySelector('#give-feedback');
  feedbackLink.addEventListener('click', event => {
    event.preventDefault();
    openDialog(feedbackDialog, feedbackLink);
  });

  for (const form of document.querySelectorAll('.mail-form')) {
    const feedback = form.id === 'feedback-form';
    const status = form.querySelector('.form-status');
    const draft = () => {
      for (const field of form.querySelectorAll('[required]')) {
        if (field.validity.valid && !field.value.trim()) field.setCustomValidity('Enter a value.');
      }
      if (!form.reportValidity()) return null;
      const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
      const subject = feedback ? 'Portfolio feedback from ' + fields.name : fields.subject;
      const lines = ['Name: ' + fields.name, 'Email: ' + fields.email];
      if (feedback) {
        if (fields.organization) lines.push('Organization: ' + fields.organization);
        if (fields.designation) lines.push('Designation: ' + fields.designation);
        if (fields.rating) lines.push('Rating: ' + fields.rating + '/5');
      }
      const body = [...lines, '', fields.message].join('\r\n');
      return { subject, body };
    };
    form.hidden = false;
    form.addEventListener('input', event => {
      event.target.setCustomValidity?.('');
      status.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const message = draft();
      if (!message) return;
      announce('Opening your email application. Review and send the draft there.', status);
      location.href = 'mailto:' + address + '?subject=' + encodeURIComponent(message.subject) + '&body=' + encodeURIComponent(message.body);
    });
    form.querySelector('[data-copy-form]').addEventListener('click', () => {
      const message = draft();
      if (message) copyText('Subject: ' + message.subject + '\r\n\r\n' + message.body, feedback ? 'Feedback copied.' : 'Message copied.', status);
    });
  }

  // The simulated terminal only handles these explicitly defined commands.
  const terminal = document.querySelector('#terminal-form');
  const commandInput = document.querySelector('#terminal-command');
  const output = document.querySelector('#terminal-output');
  const historyItems = [];
  let historyIndex = 0;
  let savedDraft = '';
  const terminalLink = (label, href) => {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    if (href.startsWith('#')) {
      link.addEventListener('click', event => {
        event.preventDefault();
        goTo(document.getElementById(href.slice(1)));
      });
    }
    return link;
  };
  const linesFrom = (selector, formatter) => [...document.querySelectorAll(selector)].map(formatter);
  const commands = new Map([
    ['help', () => [...commands.keys()].join(' · ')],
    ['whoami', () => 'Dhananjay Shirse (@dhananjay-77) · Web Developer, Software Developer & Data Analyst'],
    ['about', () => [cleanText(document.querySelector('#about p')), terminalLink('About Dhananjay Shirse', '#about')]],
    ['skills', () => linesFrom('.skills > div', group => cleanText(group.querySelector('dt')) + ': ' + cleanText(group.querySelector('dd')))],
    ['projects', () => projects.map(project => terminalLink(cleanText(project.querySelector('h3')), '#' + project.id))],
    ['experience', () => linesFrom('#experience .entries article', article => cleanText(article.querySelector('h3')) + ' · ' + cleanText(article.querySelector('.eyebrow')))],
    ['education', () => linesFrom('#education article', article => cleanText(article.querySelector('h3')) + ' · ' + cleanText(article.querySelector('.eyebrow')))],
    ['contact', () => [terminalLink(address, 'mailto:' + address), terminalLink('Contact section', '#contact')]],
    ['github', () => terminalLink('GitHub · dhananjay-77', document.querySelector('.hero-meta [aria-label="GitHub"]').href)],
    ['linkedin', () => terminalLink('LinkedIn · Dhananjay Shirse', document.querySelector('.hero-meta [aria-label="LinkedIn"]').href)],
    ['resume', () => terminalLink('Open the printable résumé', 'resume.html')],
    ['focus', () => 'Web development, custom software and Excel reporting'],
    ['stack', () => 'HTML · CSS · JavaScript · PHP · MySQL · Python · Microsoft Excel'],
    ['status', () => 'Open to IT opportunities · Chhatrapati Sambhajinagar, Maharashtra, India'],
    ['clear', () => output.replaceChildren()]
  ]);
  terminal.hidden = false;
  enable('clear-terminal', () => {
    output.replaceChildren();
    commandInput.focus();
  });
  terminal.addEventListener('submit', event => {
    event.preventDefault();
    const value = commandInput.value.trim();
    if (!value) return;
    historyItems.push(value);
    if (historyItems.length > 100) historyItems.shift();
    historyIndex = historyItems.length;
    savedDraft = '';
    commandInput.value = '';
    const command = value.toLowerCase();
    const run = commands.get(command);
    const result = run ? run() : 'Unknown command. Type help for the command list.';
    if (command === 'clear') return;
    const item = document.createElement('div');
    item.className = 'terminal-response';
    const prompt = document.createElement('p');
    prompt.className = 'terminal-prompt';
    prompt.textContent = '$ ' + value;
    item.append(prompt);
    for (const line of Array.isArray(result) ? result : [result]) {
      const row = document.createElement('div');
      row.append(line);
      item.append(row);
    }
    output.append(item);
    if (output.children.length > 100) output.firstElementChild.remove();
    output.scrollTop = output.scrollHeight;
  });
  commandInput.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) || !historyItems.length) return;
    event.preventDefault();
    if (historyIndex === historyItems.length) savedDraft = commandInput.value;
    historyIndex = Math.max(0, Math.min(historyItems.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
    commandInput.value = historyItems[historyIndex] ?? savedDraft;
    commandInput.setSelectionRange(commandInput.value.length, commandInput.value.length);
  });
})();
