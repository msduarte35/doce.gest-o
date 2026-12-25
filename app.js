const STORAGE_KEY = "docegest-mvp-v1";

const initialData = {
  orders: [
    { id: "PED-1001", clientId: "CLI-001", clientName: "Mariana Costa", phone: "(11) 98765-4321", cake: "Bolo de aniversário", theme: "Festa floral", date: "2026-12-28", time: "14:00", value: 280, status: "Agendado", notes: "Cobertura branca, flores rosa e 35 anos." },
    { id: "PED-1002", clientId: "CLI-002", clientName: "Carlos Mendes", phone: "(11) 99123-4567", cake: "Bolo de casamento", theme: "Minimalista", date: "2026-12-29", time: "18:30", value: 620, status: "Em produção", notes: "Dois andares, detalhes dourados." },
    { id: "PED-1003", clientId: "CLI-003", clientName: "Ana Luiza", phone: "(11) 99555-1002", cake: "Bolo infantil", theme: "Unicórnio", date: "2026-12-26", time: "15:30", value: 190, status: "Realizado", notes: "Chantininho colorido." },
    { id: "PED-1004", clientId: "CLI-004", clientName: "Renata Silva", phone: "(11) 98888-3322", cake: "Bolo de chocolate", theme: "Chocolate", date: "2027-01-03", time: "11:00", value: 145, status: "Agendado", notes: "Sem frutas." },
    { id: "PED-1005", clientId: "CLI-005", clientName: "Beatriz Alves", phone: "(11) 97777-2200", cake: "Bolo de festa", theme: "Borboletas", date: "2026-12-24", time: "16:00", value: 240, status: "Realizado", notes: "Tema lilás." }
  ],
  clients: [
    { id: "CLI-001", name: "Mariana Costa", phone: "(11) 98765-4321", email: "mariana@email.com", birthday: "1991-08-12", address: "Rua das Flores, 120" },
    { id: "CLI-002", name: "Carlos Mendes", phone: "(11) 99123-4567", email: "carlos@email.com", birthday: "1988-03-20", address: "Av. Paulista, 900" },
    { id: "CLI-003", name: "Ana Luiza", phone: "(11) 99555-1002", email: "ana@email.com", birthday: "1996-11-05", address: "Rua do Sol, 34" },
    { id: "CLI-004", name: "Renata Silva", phone: "(11) 98888-3322", email: "renata@email.com", birthday: "1994-06-18", address: "Rua Nova, 67" },
    { id: "CLI-005", name: "Beatriz Alves", phone: "(11) 97777-2200", email: "beatriz@email.com", birthday: "1999-01-30", address: "Rua Verde, 45" }
  ],
  themes: [
    { id: "TEM-001", name: "Festa floral", icon: "🌸", category: "Aniversário", description: "Flores delicadas, tons suaves e acabamento romântico.", tags: ["Flores", "Romântico", "Pastel"] },
    { id: "TEM-002", name: "Minimalista", icon: "🤍", category: "Casamento", description: "Design clean com acabamento elegante e detalhes dourados.", tags: ["Elegante", "Clean", "Dourado"] },
    { id: "TEM-003", name: "Unicórnio", icon: "🦄", category: "Infantil", description: "Cores mágicas, chifre dourado e decoração encantada.", tags: ["Infantil", "Colorido", "Mágico"] },
    { id: "TEM-004", name: "Chocolate", icon: "🍫", category: "Sabor", description: "Decoração intensa para os amantes de chocolate.", tags: ["Chocolate", "Elegante"] },
    { id: "TEM-005", name: "Borboletas", icon: "🦋", category: "Aniversário", description: "Borboletas delicadas em tons lilás e rosa.", tags: ["Borboletas", "Lilás", "Delicado"] }
  ]
};

let data = loadData();
let currentPage = "dashboard";
let calendarCursor = new Date();
let searchTerm = "";

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(initialData);
  } catch {
    return structuredClone(initialData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(value, options = { day: "2-digit", month: "short" }) {
  if (!value) return "—";
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", options);
}

function initials(name) {
  return name.split(" ").slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function nextId(prefix, records, start = 1) {
  const used = new Set(records.map(record => Number(record.id.replace(/^\D+/, ""))));
  let number = start;
  while (used.has(number)) number++;
  return `${prefix}-${String(number).padStart(3, "0")}`;
}

function statusClass(status) {
  return status.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
}

function orderCountForClient(clientId) {
  return data.orders.filter(order => order.clientId === clientId).length;
}

function clientRevenue(clientId) {
  return data.orders.filter(order => order.clientId === clientId).reduce((sum, order) => sum + Number(order.value), 0);
}

function setPage(page) {
  currentPage = page;
  document.querySelectorAll(".nav-item[data-page]").forEach(item => item.classList.toggle("active", item.dataset.page === page));
  const titles = {
    dashboard: ["Painel principal", "Visão geral"],
    orders: ["Gestão de vendas", "Pedidos"],
    clients: ["Base de contatos", "Clientes"],
    themes: ["Catálogo criativo", "Temas para bolos"],
    schedule: ["Produção e entregas", "Agenda"],
    reports: ["Análise do negócio", "Relatórios"]
  };
  document.getElementById("pageEyebrow").textContent = titles[page][0];
  document.getElementById("pageTitle").textContent = titles[page][1];
  document.getElementById("sidebar").classList.remove("open");
  render();
}

function render() {
  const app = document.getElementById("app");
  document.getElementById("ordersCount").textContent = data.orders.filter(order => order.status !== "Realizado").length;
  const renderers = { dashboard: renderDashboard, orders: renderOrders, clients: renderClients, themes: renderThemes, schedule: renderSchedule, reports: renderReports };
  app.innerHTML = renderers[currentPage]();
  bindPageEvents();
}

function renderDashboard() {
  const completed = data.orders.filter(order => order.status === "Realizado");
  const upcoming = data.orders.filter(order => order.status !== "Realizado").sort((a, b) => a.date.localeCompare(b.date));
  const revenue = completed.reduce((sum, order) => sum + Number(order.value), 0);
  const today = new Date().toISOString().slice(0, 10);
  const monthRevenue = completed.filter(order => order.date.startsWith(today.slice(0, 7))).reduce((sum, order) => sum + Number(order.value), 0);

  return `
    <div class="page-header">
      <div><h2>Bom dia! Aqui está o resumo da confeitaria.</h2><p>Acompanhe pedidos, produção e faturamento em um só lugar.</p></div>
      <button class="primary-button" onclick="openOrderModal()">＋ Novo pedido</button>
    </div>
    <div class="metric-grid">
      ${metric("▤", "Pedidos ativos", upcoming.length, "Acompanhe sua produção")}
      ${metric("◷", "Agendamentos", upcoming.filter(o => o.status === "Agendado").length, "Próximas entregas")}
      ${metric("✓", "Pedidos realizados", completed.length, "Concluídos")}
      ${metric("R$", "Faturamento realizado", formatCurrency(revenue), formatCurrency(monthRevenue) + " neste mês")}
    </div>
    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-header"><h3>Pedidos recentes</h3><button class="text-button" onclick="setPage('orders')">Ver todos →</button></div>
        ${ordersTable(data.orders.slice().sort((a,b) => b.date.localeCompare(a.date)).slice(0, 5), true)}
      </section>
      <section class="panel">
        <div class="panel-header"><h3>Próximos agendamentos</h3><button class="text-button" onclick="setPage('schedule')">Agenda →</button></div>
        <div class="schedule-list">${upcoming.slice(0, 4).map(scheduleItem).join("") || emptyInline("Nenhum agendamento futuro")}</div>
      </section>
    </div>`;
}

function metric(icon, label, value, detail) {
  return `<article class="metric-card"><div class="metric-icon">${icon}</div><div><span>${label}</span><strong>${value}</strong><small>${detail}</small></div></article>`;
}

function ordersTable(orders, compact = false) {
  if (!orders.length) return `<div class="empty-state"><strong>Nenhum pedido encontrado</strong>Crie um pedido para começar.</div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Valor</th><th>Status</th>${compact ? "" : "<th>Ações</th>"}</tr></thead><tbody>
    ${orders.map(order => `<tr>
      <td><strong>${order.id}</strong><br><span class="muted">${escapeHtml(order.cake)}</span></td>
      <td><div class="customer-cell"><div class="avatar">${initials(order.clientName)}</div><div><strong>${escapeHtml(order.clientName)}</strong><span>${escapeHtml(order.phone)}</span></div></div></td>
      <td>${formatDate(order.date)}<br><span class="muted">${order.time}</span></td>
      <td><strong>${formatCurrency(order.value)}</strong></td>
      <td><span class="status ${statusClass(order.status)}">${order.status}</span></td>
      ${compact ? "" : `<td><div class="action-menu"><button class="table-action" onclick="openOrderModal('${order.id}')">Editar</button><button class="table-action danger" onclick="deleteOrder('${order.id}')">Excluir</button></div></td>`}
    </tr>`).join("")}</tbody></table></div>`;
}

function scheduleItem(order) {
  const date = new Date(`${order.date}T12:00:00`);
  return `<div class="schedule-item"><div class="date-box"><strong>${date.getDate()}</strong><span>${date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span></div><div><h4>${escapeHtml(order.cake)}</h4><p>${escapeHtml(order.clientName)} · ${order.time}</p></div></div>`;
}

function renderOrders() {
  const filtered = filteredOrders();
  return `<div class="page-header"><div><h2>Controle de pedidos</h2><p>Gerencie todos os pedidos, status e entregas.</p></div><button class="primary-button" onclick="openOrderModal()">＋ Novo pedido</button></div>
    <section class="panel">
      <div class="toolbar">
        <input id="orderSearch" type="search" placeholder="Buscar cliente, pedido ou bolo..." value="${escapeHtml(searchTerm)}" />
        <select id="statusFilter"><option value="">Todos os status</option>${["Agendado","Em produção","Realizado","Cancelado"].map(s => `<option>${s}</option>`).join("")}</select>
        <select id="dateFilter"><option value="">Todas as datas</option><option value="upcoming">Próximos</option><option value="completed">Realizados</option></select>
      </div>
      ${ordersTable(filtered)}
    </section>`;
}

function filteredOrders() {
  const status = document.getElementById("statusFilter")?.value || "";
  const dateFilter = document.getElementById("dateFilter")?.value || "";
  const today = new Date().toISOString().slice(0, 10);
  return data.orders.filter(order => {
    const haystack = `${order.id} ${order.clientName} ${order.cake} ${order.theme}`.toLowerCase();
    const matchesSearch = haystack.includes(searchTerm.toLowerCase());
    const matchesStatus = !status || order.status === status;
    const matchesDate = !dateFilter || (dateFilter === "upcoming" ? order.date >= today && order.status !== "Realizado" : order.status === "Realizado");
    return matchesSearch && matchesStatus && matchesDate;
  }).sort((a,b) => a.date.localeCompare(b.date));
}

function renderClients() {
  const filtered = data.clients.filter(client => `${client.name} ${client.phone} ${client.email}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return `<div class="page-header"><div><h2>Clientes</h2><p>Histórico, contatos e informações de seus clientes.</p></div><button class="primary-button" onclick="openClientModal()">＋ Novo cliente</button></div>
    <div class="client-grid">${filtered.map(client => `<article class="client-card">
      <div class="client-card-top"><div class="avatar">${initials(client.name)}</div><div><h3>${escapeHtml(client.name)}</h3><p>${escapeHtml(client.phone)}</p></div></div>
      <p>✉ ${escapeHtml(client.email)}</p><p>⌂ ${escapeHtml(client.address)}</p>
      <div class="client-stats"><div><span>Pedidos</span><strong>${orderCountForClient(client.id)}</strong></div><div><span>Total gasto</span><strong>${formatCurrency(clientRevenue(client.id))}</strong></div></div>
      <div class="card-actions"><button class="table-action" onclick="openClientModal('${client.id}')">Editar</button><button class="table-action danger" onclick="deleteClient('${client.id}')">Excluir</button></div>
    </article>`).join("") || `<div class="empty-state"><strong>Nenhum cliente encontrado</strong></div>`}</div>`;
}

function renderThemes() {
  const filtered = data.themes.filter(theme => `${theme.name} ${theme.category} ${theme.tags.join(" ")}`.toLowerCase().includes(searchTerm.toLowerCase()));
  return `<div class="page-header"><div><h2>Temas para bolos</h2><p>Catálogo de ideias para agilizar novos pedidos.</p></div><button class="primary-button" onclick="openThemeModal()">＋ Novo tema</button></div>
    <div class="theme-grid">${filtered.map(theme => `<article class="theme-card">
      <div class="theme-preview">${theme.icon}</div><h3>${escapeHtml(theme.name)}</h3><p>${escapeHtml(theme.description)}</p>
      <div class="theme-tags"><span class="tag">${escapeHtml(theme.category)}</span>${theme.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
      <div class="card-actions"><button class="table-action" onclick="openThemeModal('${theme.id}')">Editar</button><button class="table-action danger" onclick="deleteTheme('${theme.id}')">Excluir</button></div>
    </article>`).join("") || `<div class="empty-state"><strong>Nenhum tema encontrado</strong></div>`}</div>`;
}

function renderSchedule() {
  const monthName = calendarCursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const year = calendarCursor.getFullYear(), month = calendarCursor.getMonth();
  const first = new Date(year, month, 1), start = new Date(year, month, 1 - first.getDay());
  const days = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(start); date.setDate(start.getDate() + i);
    const iso = date.toISOString().slice(0,10);
    const dayOrders = data.orders.filter(o => o.date === iso && o.status !== "Cancelado");
    days.push(`<div class="day ${date.getMonth() !== month ? "outside" : ""} ${iso === new Date().toISOString().slice(0,10) ? "today" : ""}">
      <div class="day-number">${date.getDate()}</div>${dayOrders.map(o => `<span class="calendar-event" title="${escapeHtml(o.clientName)}">${o.time} · ${escapeHtml(o.cake)}</span>`).join("")}
    </div>`);
  }
  return `<div class="page-header"><div><h2>Agenda de pedidos</h2><p>Visualize entregas e produção por dia.</p></div><button class="primary-button" onclick="openOrderModal()">＋ Agendar pedido</button></div>
    <section class="panel calendar-panel"><div class="calendar-header"><h3>${monthName}</h3><div class="calendar-nav"><button class="icon-button" onclick="moveCalendar(-1)">‹</button><button class="secondary-button" onclick="todayCalendar()">Hoje</button><button class="icon-button" onclick="moveCalendar(1)">›</button></div></div>
      <div class="calendar-grid">${["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(d => `<div class="weekday">${d}</div>`).join("")}${days.join("")}</div>
    </section>`;
}

function renderReports() {
  const completed = data.orders.filter(o => o.status === "Realizado");
  const total = completed.reduce((sum, o) => sum + Number(o.value), 0);
  const avg = completed.length ? total / completed.length : 0;
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(); date.setMonth(date.getMonth() - i);
    const key = date.toISOString().slice(0,7);
    const value = completed.filter(o => o.date.startsWith(key)).reduce((sum,o) => sum + Number(o.value),0);
    months.push({ label: date.toLocaleDateString("pt-BR",{month:"short"}).replace(".",""), value });
  }
  const max = Math.max(...months.map(m => m.value), 1);
  const statuses = ["Agendado","Em produção","Realizado","Cancelado"].map(status => ({ status, count: data.orders.filter(o => o.status === status).length }));
  return `<div class="page-header"><div><h2>Relatórios</h2><p>Indicadores para acompanhar o crescimento da confeitaria.</p></div><button class="secondary-button" onclick="exportReport()">⇩ Exportar CSV</button></div>
    <div class="metric-grid">${metric("R$", "Faturamento realizado", formatCurrency(total), "Pedidos concluídos")}${metric("✓", "Ticket médio", formatCurrency(avg), "Por pedido realizado")}${metric("▤", "Total de pedidos", data.orders.length, "Todos os status")}${metric("♙", "Clientes cadastrados", data.clients.length, "Base ativa")}</div>
    <div class="report-grid"><section class="panel"><div class="panel-header"><h3>Faturamento dos últimos 6 meses</h3></div><div class="chart">${months.map(m => `<div class="chart-column"><div class="chart-bar" style="height:${Math.max(3, m.value/max*100)}%" title="${formatCurrency(m.value)}"></div><span>${m.label}</span></div>`).join("")}</div></section>
      <section class="panel"><div class="panel-header"><h3>Pedidos por status</h3></div><div class="report-list">${statuses.map(item => `<div class="report-row"><div><strong>${item.status}</strong><span>${item.count} pedido(s)</span></div><span class="status ${statusClass(item.status)}">${item.count}</span></div>`).join("")}</div></section>
    </div>`;
}

function bindPageEvents() {
  const search = document.getElementById("orderSearch");
  if (search) {
    search.addEventListener("input", event => { searchTerm = event.target.value; render(); document.getElementById("orderSearch")?.focus(); });
  }
  ["statusFilter","dateFilter"].forEach(id => document.getElementById(id)?.addEventListener("change", () => render()));
}

function openModal(title, eyebrow, body) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalEyebrow").textContent = eyebrow;
  document.getElementById("modalBody").innerHTML = body;
  document.getElementById("modalBackdrop").hidden = false;
  document.getElementById("modalBackdrop").querySelector("input, select, textarea")?.focus();
}

function closeModal() {
  document.getElementById("modalBackdrop").hidden = true;
}

function openOrderModal(id = "") {
  const order = data.orders.find(o => o.id === id);
  const defaultDate = new Date(Date.now()+86400000).toISOString().slice(0,10);
  openModal(order ? "Editar pedido" : "Novo pedido", "Pedido", `
    <form id="orderForm">
      <div class="form-grid">
        <div class="form-field"><label>Cliente</label><select name="clientId" required><option value="">Selecione...</option>${data.clients.map(c => `<option value="${c.id}" ${order?.clientId === c.id ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>Tipo de bolo</label><input name="cake" value="${escapeHtml(order?.cake || "")}" placeholder="Ex.: Bolo de aniversário" required /></div>
        <div class="form-field"><label>Tema</label><select name="theme"><option value="">Sem tema</option>${data.themes.map(t => `<option ${order?.theme === t.name ? "selected" : ""}>${escapeHtml(t.name)}</option>`).join("")}</select></div>
        <div class="form-field"><label>Status</label><select name="status">${["Agendado","Em produção","Realizado","Cancelado"].map(s => `<option ${order?.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
        <div class="form-field"><label>Data de entrega</label><input type="date" name="date" value="${order?.date || defaultDate}" required /></div>
        <div class="form-field"><label>Horário</label><input type="time" name="time" value="${order?.time || "14:00"}" required /></div>
        <div class="form-field full"><label>Valor (R$)</label><input type="number" name="value" min="0" step=".01" value="${order?.value || ""}" required /></div>
        <div class="form-field full"><label>Observações</label><textarea name="notes" placeholder="Detalhes de sabor, decoração, tamanho...">${escapeHtml(order?.notes || "")}</textarea></div>
      </div>
      <div class="modal-footer"><button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button><button type="submit" class="primary-button">${order ? "Salvar alterações" : "Criar pedido"}</button></div>
    </form>`);
  document.getElementById("orderForm").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.target), client = data.clients.find(c => c.id === form.get("clientId"));
    const payload = {
      id: order?.id || nextId("PED", data.orders, 1001), clientId: client.id, clientName: client.name, phone: client.phone,
      cake: form.get("cake"), theme: form.get("theme"), date: form.get("date"), time: form.get("time"),
      value: Number(form.get("value")), status: form.get("status"), notes: form.get("notes")
    };
    if (order) Object.assign(order, payload); else data.orders.push(payload);
    saveData(); closeModal(); render(); toast(order ? "Pedido atualizado!" : "Pedido criado!");
  });
}

function openClientModal(id = "") {
  const client = data.clients.find(c => c.id === id);
  openModal(client ? "Editar cliente" : "Novo cliente", "Cliente", `<form id="clientForm"><div class="form-grid">
    <div class="form-field full"><label>Nome completo</label><input name="name" value="${escapeHtml(client?.name || "")}" required /></div>
    <div class="form-field"><label>Telefone</label><input name="phone" value="${escapeHtml(client?.phone || "")}" required /></div>
    <div class="form-field"><label>E-mail</label><input type="email" name="email" value="${escapeHtml(client?.email || "")}" /></div>
    <div class="form-field"><label>Aniversário</label><input type="date" name="birthday" value="${client?.birthday || ""}" /></div>
    <div class="form-field"><label>Endereço</label><input name="address" value="${escapeHtml(client?.address || "")}" /></div>
    </div><div class="modal-footer"><button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button><button type="submit" class="primary-button">Salvar cliente</button></div></form>`);
  document.getElementById("clientForm").addEventListener("submit", event => {
    event.preventDefault(); const form = new FormData(event.target);
    const payload = Object.fromEntries(form.entries());
    if (client) Object.assign(client, payload); else data.clients.push({ id: nextId("CLI", data.clients), ...payload });
    saveData(); closeModal(); render(); toast(client ? "Cliente atualizado!" : "Cliente cadastrado!");
  });
}

function openThemeModal(id = "") {
  const theme = data.themes.find(t => t.id === id);
  openModal(theme ? "Editar tema" : "Novo tema", "Tema", `<form id="themeForm"><div class="form-grid">
    <div class="form-field"><label>Nome do tema</label><input name="name" value="${escapeHtml(theme?.name || "")}" required /></div>
    <div class="form-field"><label>Ícone</label><input name="icon" value="${escapeHtml(theme?.icon || "🎂")}" required /></div>
    <div class="form-field"><label>Categoria</label><input name="category" value="${escapeHtml(theme?.category || "")}" required /></div>
    <div class="form-field"><label>Tags (separadas por vírgula)</label><input name="tags" value="${theme?.tags.join(", ") || ""}" /></div>
    <div class="form-field full"><label>Descrição</label><textarea name="description">${escapeHtml(theme?.description || "")}</textarea></div>
    </div><div class="modal-footer"><button type="button" class="secondary-button" onclick="closeModal()">Cancelar</button><button type="submit" class="primary-button">Salvar tema</button></div></form>`);
  document.getElementById("themeForm").addEventListener("submit", event => {
    event.preventDefault(); const form = new FormData(event.target);
    const payload = { name: form.get("name"), icon: form.get("icon"), category: form.get("category"), description: form.get("description"), tags: form.get("tags").split(",").map(t=>t.trim()).filter(Boolean) };
    if (theme) Object.assign(theme, payload); else data.themes.push({ id: nextId("TEM", data.themes), ...payload });
    saveData(); closeModal(); render(); toast(theme ? "Tema atualizado!" : "Tema cadastrado!");
  });
}

function deleteOrder(id) {
  if (!confirm("Excluir este pedido?")) return;
  data.orders = data.orders.filter(o => o.id !== id); saveData(); render(); toast("Pedido excluído.");
}
function deleteClient(id) {
  if (data.orders.some(o => o.clientId === id)) return alert("Este cliente possui pedidos. Exclua os pedidos antes.");
  if (!confirm("Excluir este cliente?")) return;
  data.clients = data.clients.filter(c => c.id !== id); saveData(); render(); toast("Cliente excluído.");
}
function deleteTheme(id) {
  if (!confirm("Excluir este tema?")) return;
  data.themes = data.themes.filter(t => t.id !== id); saveData(); render(); toast("Tema excluído.");
}

function moveCalendar(amount) { calendarCursor.setMonth(calendarCursor.getMonth() + amount); render(); }
function todayCalendar() { calendarCursor = new Date(); render(); }

function exportReport() {
  const rows = [["Pedido","Cliente","Bolo","Tema","Data","Valor","Status"], ...data.orders.map(o => [o.id,o.clientName,o.cake,o.theme,o.date,o.value,o.status])];
  const csv = rows.map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff"+csv], { type:"text/csv;charset=utf-8" }));
  link.download = "relatorio-docegest.csv"; link.click(); URL.revokeObjectURL(link.href);
  toast("Relatório exportado!");
}

function toast(message) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = message;
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

document.querySelectorAll(".nav-item[data-page]").forEach(item => item.addEventListener("click", () => setPage(item.dataset.page)));
document.getElementById("newOrderButton").addEventListener("click", () => openOrderModal());
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", event => { if (event.target.id === "modalBackdrop") closeModal(); });
document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("globalSearch").addEventListener("input", event => { searchTerm = event.target.value; render(); });
document.getElementById("resetData").addEventListener("click", () => {
  if (!confirm("Restaurar todos os dados de exemplo?")) return;
  data = structuredClone(initialData); saveData(); render(); toast("Dados restaurados!");
});
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

render();
