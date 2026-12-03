(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const inputEl = $('graph-input');
  const statusEl = $('status');
  const resultEl = $('route-results');
  const exportButton = $('export');
  const allocateButton = $('allocate');
  const LIMITS = { bytes: 131072, nodes: 40, edges: 80, hops: 6, routes: 2000, expansions: 50000, amount: 1e15 };

  const sample = {
    schema_version: '1.0.0',
    model: 'user-supplied-linear-impact-paper-graph',
    start_node: 'usd-a-t0',
    start_amount: 1000,
    max_hops: 4,
    max_settlement_days: 2,
    nodes: [
      { id: 'usd-a-t0', venue: 'DEMO-A', account: 'treasury', asset: 'USD', settlement_day: 0, balance: 5000 },
      { id: 'btc-b-t0', venue: 'DEMO-B', account: 'spot', asset: 'BTC', settlement_day: 0, balance: 0 },
      { id: 'btc-c-t1', venue: 'DEMO-C', account: 'spot', asset: 'BTC', settlement_day: 1, balance: 0 },
      { id: 'usd-a-t1', venue: 'DEMO-A', account: 'treasury', asset: 'USD', settlement_day: 1, balance: 0 }
    ],
    edges: [
      { id: 'a-b-shared', from: 'usd-a-t0', to: 'btc-b-t0', rate: 0.0000200, fee_bps: 8, impact_bps: 35, capacity: 900, settlement_days: 0, freshness: 'synthetic example' },
      { id: 'b-a-sell', from: 'btc-b-t0', to: 'usd-a-t1', rate: 50100, fee_bps: 10, impact_bps: 12, capacity: 0.035, settlement_days: 1, freshness: 'synthetic example' },
      { id: 'b-c-bridge', from: 'btc-b-t0', to: 'btc-c-t1', rate: 1, fee_bps: 4, impact_bps: 8, capacity: 0.035, settlement_days: 1, freshness: 'synthetic example' },
      { id: 'c-a-sell', from: 'btc-c-t1', to: 'usd-a-t1', rate: 50300, fee_bps: 12, impact_bps: 16, capacity: 0.024, settlement_days: 0, freshness: 'synthetic example' }
    ]
  };

  const setStatus = (message, kind = '') => {
    statusEl.textContent = message;
    statusEl.dataset.kind = kind;
  };
  const finite = (value) => typeof value === 'number' && Number.isFinite(value);
  const fmt = (value) => new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 9 }).format(value);

  function boundedText(value, field, max = 80) {
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f\u007f]/.test(value)) throw new Error(`${field}: требуется непустой текст до ${max} символов без управляющих символов.`);
    return value;
  }

  function exactKeys(value, allowed, field) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${field}: ожидается объект.`);
    const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
    if (unknown.length) throw new Error(`${field}: неизвестные поля: ${unknown.slice(0, 5).join(', ')}.`);
  }

  function validate(rawText) {
    if (new TextEncoder().encode(rawText).byteLength > LIMITS.bytes) throw new Error('JSON превышает ограничение 128 KiB.');
    let data;
    try { data = JSON.parse(rawText); } catch (_) { throw new Error('Не удалось прочитать JSON. Проверьте синтаксис.'); }
    exactKeys(data, ['schema_version', 'model', 'start_node', 'start_amount', 'max_hops', 'max_settlement_days', 'nodes', 'edges'], 'Корень JSON');
    if (data.schema_version !== '1.0.0' || data.model !== 'user-supplied-linear-impact-paper-graph') throw new Error('Поддерживается только schema 1.0.0 для локального paper graph.');
    if (!Array.isArray(data.nodes) || data.nodes.length < 2 || data.nodes.length > LIMITS.nodes) throw new Error(`Число узлов должно быть от 2 до ${LIMITS.nodes}.`);
    if (!Array.isArray(data.edges) || data.edges.length < 1 || data.edges.length > LIMITS.edges) throw new Error(`Число рёбер должно быть от 1 до ${LIMITS.edges}.`);

    const ids = new Set();
    const nodes = new Map();
    for (const [index, node] of data.nodes.entries()) {
      exactKeys(node, ['id', 'venue', 'account', 'asset', 'settlement_day', 'balance'], `nodes[${index}]`);
      const id = boundedText(node?.id, `nodes[${index}].id`, 40);
      if (!/^[A-Za-z0-9_-]+$/.test(id) || ids.has(id)) throw new Error(`Узел ${id}: ID должен быть уникальным и содержать только латиницу, цифры, _ или -.`);
      ids.add(id);
      const settlementDay = node.settlement_day;
      const balance = node.balance;
      if (!Number.isInteger(settlementDay) || settlementDay < 0 || settlementDay > 30) throw new Error(`${id}: settlement_day должен быть целым числом от 0 до 30.`);
      if (!finite(balance) || balance < 0 || balance > 1e15) throw new Error(`${id}: balance должен быть конечным числом от 0 до 1e15.`);
      nodes.set(id, {
        id,
        venue: boundedText(node.venue, `${id}.venue`),
        account: boundedText(node.account, `${id}.account`),
        asset: boundedText(node.asset, `${id}.asset`),
        settlement_day: settlementDay,
        balance
      });
    }
    if (!nodes.has(data.start_node)) throw new Error('start_node должен ссылаться на существующий узел.');
    if (!finite(data.start_amount) || data.start_amount <= 0 || data.start_amount > 1e15) throw new Error('start_amount должен быть больше нуля и не превышать 1e15.');
    const start = nodes.get(data.start_node);
    if (data.start_amount > start.balance) throw new Error(`Стартовый баланс ${fmt(start.balance)} ${start.asset} меньше выбранного размера ${fmt(data.start_amount)}.`);
    if (!Number.isInteger(data.max_hops) || data.max_hops < 1 || data.max_hops > LIMITS.hops) throw new Error(`max_hops должен быть от 1 до ${LIMITS.hops}.`);
    if (!Number.isInteger(data.max_settlement_days) || data.max_settlement_days < 0 || data.max_settlement_days > 30) throw new Error('max_settlement_days должен быть целым числом от 0 до 30.');

    const edgeIds = new Set();
    const adjacency = new Map([...nodes.keys()].map((id) => [id, []]));
    for (const [index, edge] of data.edges.entries()) {
      exactKeys(edge, ['id', 'from', 'to', 'rate', 'fee_bps', 'impact_bps', 'capacity', 'settlement_days', 'freshness'], `edges[${index}]`);
      const id = boundedText(edge?.id, `edges[${index}].id`, 40);
      if (!/^[A-Za-z0-9_-]+$/.test(id) || edgeIds.has(id)) throw new Error(`Ребро ${id}: ID должен быть уникальным и содержать только латиницу, цифры, _ или -.`);
      edgeIds.add(id);
      if (!nodes.has(edge.from) || !nodes.has(edge.to) || edge.from === edge.to) throw new Error(`${id}: from/to должны ссылаться на разные существующие узлы.`);
      if (!finite(edge.rate) || edge.rate <= 0 || edge.rate > 1e12) throw new Error(`${id}: rate должен быть конечным положительным числом.`);
      if (!finite(edge.capacity) || edge.capacity <= 0 || edge.capacity > 1e15) throw new Error(`${id}: capacity должен быть больше нуля.`);
      if (!Number.isInteger(edge.fee_bps) || edge.fee_bps < 0 || edge.fee_bps > 9999) throw new Error(`${id}: fee_bps должен быть целым числом 0–9999.`);
      if (!Number.isInteger(edge.impact_bps) || edge.impact_bps < 0 || edge.impact_bps > 10000) throw new Error(`${id}: impact_bps должен быть целым числом 0–10000.`);
      if (!Number.isInteger(edge.settlement_days) || edge.settlement_days < 0 || edge.settlement_days > 30) throw new Error(`${id}: settlement_days должен быть целым числом 0–30.`);
      adjacency.get(edge.from).push({
        id,
        from: edge.from,
        to: edge.to,
        rate: edge.rate,
        fee_bps: edge.fee_bps,
        impact_bps: edge.impact_bps,
        capacity: edge.capacity,
        settlement_days: edge.settlement_days,
        freshness: edge.freshness === undefined ? 'не указана' : boundedText(edge.freshness, `${id}.freshness`, 80)
      });
    }
    for (const list of adjacency.values()) list.sort((a, b) => a.id.localeCompare(b.id));
    return { nodes, adjacency, start, startAmount: data.start_amount, maxHops: data.max_hops, maxDays: data.max_settlement_days };
  }

  function sameReturnAccount(start, candidate) {
    return candidate.id !== start.id
      && candidate.venue === start.venue
      && candidate.account === start.account
      && candidate.asset === start.asset
      && candidate.settlement_day >= start.settlement_day;
  }

  function findRoutes(graph) {
    const routes = [];
    let explored = 0;
    let truncated = false;
    const startDay = graph.start.settlement_day;

    function visit(nodeId, arrivalDay, pathNodes, pathEdges, visitedNodes) {
      if (++explored > LIMITS.expansions || routes.length >= LIMITS.routes) { truncated = true; return; }
      if (pathEdges.length > 0) {
        const node = graph.nodes.get(nodeId);
        if (sameReturnAccount(graph.start, node)) {
          const elapsedDays = Math.max(0, arrivalDay - startDay);
          routes.push({
            nodes: pathNodes.slice(),
            edges: pathEdges.slice(),
            elapsedDays,
            withinHorizon: elapsedDays <= graph.maxDays
          });
          return;
        }
      }
      if (pathEdges.length >= graph.maxHops) return;
      const outgoing = graph.adjacency.get(nodeId) || [];
      for (const edge of outgoing) {
        if (visitedNodes.has(edge.to)) continue;
        const nextNode = graph.nodes.get(edge.to);
        const nextDay = Math.max(arrivalDay + edge.settlement_days, nextNode.settlement_day);
        const nextVisited = new Set(visitedNodes);
        nextVisited.add(edge.to);
        visit(edge.to, nextDay, [...pathNodes, edge.to], [...pathEdges, edge], nextVisited);
        if (truncated) return;
      }
    }

    visit(graph.start.id, startDay, [graph.start.id], [], new Set([graph.start.id]));
    return { routes, explored: Math.min(explored, LIMITS.expansions), truncated };
  }

  function makeNode(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderRoutes(graph, search) {
    const validRoutes = search.routes.filter((route) => route.withinHorizon);
    const ordered = [...validRoutes].sort((a, b) => a.elapsedDays - b.elapsedDays || a.edges.length - b.edges.length).slice(0, 8);
    const metricValues = [String(search.routes.length), String(validRoutes.length), search.truncated ? 'ограничен' : 'полный'];
    [...$('metrics').querySelectorAll('.ag-metric strong')].forEach((el, index) => { el.textContent = metricValues[index]; });
    resultEl.className = ordered.length ? '' : 'ag-empty';
    allocateButton.disabled = ordered.length === 0;
    if (!ordered.length) {
      resultEl.textContent = search.routes.length ? 'Замкнутые маршруты найдены, но они выходят за заданный settlement horizon.' : 'В заданных ограничениях маршрут возврата к исходному venue/account/asset не найден.';
      return validRoutes;
    }
    const fragment = document.createDocumentFragment();
    for (const [index, route] of ordered.entries()) {
      const card = makeNode('article', 'ag-route');
      card.dataset.routeIndex = String(index);
      card.append(makeNode('h3', '', `Paper-маршрут ${index + 1} · ${route.edges.length} шага(ов)`));
      const path = route.nodes.map((id) => {
        const node = graph.nodes.get(id);
        return `${node.venue} / ${node.account} / ${node.asset} / T+${node.settlement_day}`;
      }).join(' → ');
      card.append(makeNode('p', '', path));
      card.append(makeNode('p', '', `Предельный горизонт: T+${route.elapsedDays}. Укажите часть общего бюджета ${fmt(graph.startAmount)} ${graph.start.asset}, которую хотите распределить по этому сценарию.`));
      const allocationLabel = makeNode('label', 'ag-allocation-field', `Paper allocation, ${graph.start.asset}`);
      const allocationInput = makeNode('input');
      allocationInput.type = 'number'; allocationInput.min = '0'; allocationInput.max = String(graph.startAmount); allocationInput.step = 'any'; allocationInput.value = '0';
      allocationInput.dataset.routeAmount = String(index); allocationInput.setAttribute('aria-label', `Размер allocation для маршрута ${index + 1}, ${graph.start.asset}`);
      allocationLabel.append(allocationInput); card.append(allocationLabel);
      const tableWrap = makeNode('div', 'ag-table-wrap');
      const table = makeNode('table', 'ag-table');
      const head = makeNode('thead');
      const headerRow = makeNode('tr');
      for (const title of ['Ребро', 'Вход / ёмкость', 'Модель после fee/impact', 'Settlement']) headerRow.append(makeNode('th', '', title));
      head.append(headerRow);
      const body = makeNode('tbody');
      for (const edge of route.edges) {
        const row = makeNode('tr');
        row.append(makeNode('td', '', `${edge.id} · ${graph.nodes.get(edge.from).asset}→${graph.nodes.get(edge.to).asset}`));
        row.append(makeNode('td', '', `до ${fmt(edge.capacity)} ${graph.nodes.get(edge.from).asset}`));
        row.append(makeNode('td', '', `rate ${fmt(edge.rate)} · fee ${edge.fee_bps} bps · impact ${edge.impact_bps} bps`));
        row.append(makeNode('td', '', `+${edge.settlement_days} d`));
        body.append(row);
      }
      table.append(head, body);
      tableWrap.append(table);
      card.append(tableWrap);
      card.append(makeNode('p', '', `User-entered edge metadata · freshness: ${route.edges.map((edge) => edge.freshness).join('; ')}`));
      card.append(makeNode('span', 'ag-tag', 'Изолированный paper-кандидат · не исполнение'));
      fragment.append(card);
    }
    if (search.truncated) fragment.append(makeNode('p', 'ag-caption', 'Перебор достиг лимита размера. Отображаются результаты только изученной части графа.'));
    resultEl.replaceChildren(fragment);
    return validRoutes;
  }

  let latestReport = null;
  let activeGraph = null;
  let activeSearch = null;
  let graphRevision = 0;
  let allocationRevision = 0;

  function invalidateGraph(message) {
    graphRevision += 1; allocationRevision += 1;
    latestReport = null; activeGraph = null; activeSearch = null;
    exportButton.disabled = true; allocateButton.disabled = true;
    $('metrics').querySelectorAll('.ag-metric strong').forEach((el) => { el.textContent = '—'; });
    resultEl.className = 'ag-empty'; resultEl.textContent = 'Результаты требуют нового запуска paper-прогона.';
    setStatus(message);
  }

  inputEl.addEventListener('input', () => invalidateGraph('Граф изменён. Повторно найдите маршруты перед allocation и экспортом.'));
  resultEl.addEventListener('input', (event) => {
    if (!event.target.matches('[data-route-amount]')) return;
    allocationRevision += 1; latestReport = null; exportButton.disabled = true;
    resultEl.querySelectorAll('.ag-allocation-result').forEach((oldResult) => oldResult.remove());
    setStatus('Размер allocation изменён. Пересчитайте общие ёмкости перед экспортом.');
  });

  function simulateJointAllocation(graph, requests) {
    const factorByEdge = new Map();
    for (const request of requests) for (const edge of request.route.edges) factorByEdge.set(edge.id, 1);

    function propagate(factors) {
      const allocations = [];
      const capacityUsage = new Map();
      for (const request of requests) {
        let amount = request.inputAmount;
        let arrivalDay = graph.start.settlement_day;
        const appliedEdges = [];
        for (const edge of request.route.edges) {
          const use = capacityUsage.get(edge.id) || { total: 0, capacity: edge.capacity };
          use.total += amount;
          capacityUsage.set(edge.id, use);
          const impactFactor = factors.get(edge.id) ?? 1;
          const output = amount * edge.rate * (1 - edge.fee_bps / 10000) * impactFactor;
          if (!Number.isFinite(output) || output <= 0 || output > LIMITS.amount) throw new Error(`Ребро ${edge.id}: выход модели вне диапазона (0; ${fmt(LIMITS.amount)}]; уменьшите allocation или проверьте rate.`);
          const nextNode = graph.nodes.get(edge.to);
          arrivalDay = Math.max(arrivalDay + edge.settlement_days, nextNode.settlement_day);
          appliedEdges.push({ id: edge.id, from: edge.from, to: edge.to, input: amount, output, capacity: edge.capacity, rate: edge.rate, fee_bps: edge.fee_bps, impact_bps: edge.impact_bps, shared_impact_factor: impactFactor });
          amount = output;
        }
        allocations.push({ route: request.route, inputAmount: request.inputAmount, finalAmount: amount, delta: amount - request.inputAmount, elapsedDays: Math.max(0, arrivalDay - graph.start.settlement_day), edges: appliedEdges });
      }
      return { allocations, capacityUsage };
    }

    let current = propagate(factorByEdge);
    let converged = false;
    let iterations = 0;
    for (iterations = 1; iterations <= 60; iterations += 1) {
      let maxDifference = 0;
      const nextFactors = new Map(factorByEdge);
      for (const [edgeId, use] of current.capacityUsage) {
        const sampleEdge = current.allocations.flatMap((allocation) => allocation.edges).find((edge) => edge.id === edgeId);
        const desired = Math.max(0, 1 - sampleEdge.impact_bps / 10000 * (use.total / use.capacity));
        const oldValue = factorByEdge.get(edgeId) ?? 1;
        maxDifference = Math.max(maxDifference, Math.abs(desired - oldValue));
        nextFactors.set(edgeId, oldValue * 0.5 + desired * 0.5);
      }
      for (const [edgeId, next] of nextFactors) factorByEdge.set(edgeId, next);
      current = propagate(factorByEdge);
      if (maxDifference < 1e-10) { converged = true; break; }
    }
    if (!converged) throw new Error('Совместная модель потоков не сошлась за 60 итераций; allocation не принята.');
    return { ...current, iterations };
  }

  function allocationMessage(graph, allocations, capacityUsage, errorText = '') {
    resultEl.querySelectorAll('.ag-allocation-result').forEach((oldResult) => oldResult.remove());
    const card = makeNode('section', 'ag-allocation-result');
    card.dataset.kind = errorText ? 'error' : 'success';
    card.append(makeNode('h3', '', errorText ? 'Allocation не прошла ограничения' : 'Совместная paper allocation проверена'));
    if (errorText) card.append(makeNode('p', '', errorText));
    else {
      const totalInput = allocations.reduce((sum, allocation) => sum + allocation.inputAmount, 0);
      const totalOutput = allocations.reduce((sum, allocation) => sum + allocation.finalAmount, 0);
      card.append(makeNode('p', '', `Общий вход ${fmt(totalInput)} ${graph.start.asset} → модельный итог ${fmt(totalOutput)} ${graph.start.asset}; разница: ${totalOutput - totalInput >= 0 ? '+' : ''}${fmt(totalOutput - totalInput)} ${graph.start.asset}.`));
    }
    if (capacityUsage.size) {
      const tableWrap = makeNode('div', 'ag-table-wrap'); const table = makeNode('table', 'ag-table');
      const head = makeNode('thead'); const header = makeNode('tr');
      for (const title of ['Общее ребро', 'Совокупный вход', 'Лимит', 'Состояние']) header.append(makeNode('th', '', title));
      head.append(header); const body = makeNode('tbody');
      for (const [id, use] of capacityUsage) {
        const row = makeNode('tr');
        const over = use.total > use.capacity + Math.max(1e-12, use.capacity * 1e-9);
        row.append(makeNode('td', '', id)); row.append(makeNode('td', '', fmt(use.total))); row.append(makeNode('td', '', fmt(use.capacity)));
        row.append(makeNode('td', '', over ? 'Превышен' : 'В пределах модели'));
        body.append(row);
      }
      table.append(head, body); tableWrap.append(table); card.append(tableWrap);
    }
    resultEl.prepend(card);
  }

  async function allocateRoutes() {
    exportButton.disabled = true;
    latestReport = null;
    if (!activeGraph || !activeSearch) return;
    const runGraphRevision = graphRevision, runAllocationRevision = allocationRevision, sourceText = inputEl.value;
    const candidates = activeSearch.routes.filter((route) => route.withinHorizon)
      .sort((a, b) => a.elapsedDays - b.elapsedDays || a.edges.length - b.edges.length).slice(0, 8);
    const requests = [];
    for (const input of resultEl.querySelectorAll('[data-route-amount]')) {
      const amount = Number(input.value);
      if (!Number.isFinite(amount) || amount < 0) { setStatus('Allocation должна быть конечным неотрицательным числом.', 'error'); return; }
      if (amount === 0) continue;
      const route = candidates[Number(input.dataset.routeAmount)];
      if (!route) { setStatus('Маршрут устарел. Пересчитайте граф перед allocation.', 'error'); return; }
      requests.push({ route, inputAmount: amount });
    }
    if (!requests.length) { setStatus('Укажите ненулевую allocation хотя бы для одного маршрута.', 'error'); return; }
    const totalInput = requests.reduce((sum, allocation) => sum + allocation.inputAmount, 0);
    if (totalInput > activeGraph.startAmount + Math.max(1e-12, activeGraph.startAmount * 1e-9)) {
      allocationMessage(activeGraph, requests, new Map(), `Суммарный вход ${fmt(totalInput)} ${activeGraph.start.asset} превышает общий бюджет ${fmt(activeGraph.startAmount)} ${activeGraph.start.asset}.`);
      setStatus('Allocation отклонена: превышен общий budget.', 'error'); return;
    }
    if (totalInput > activeGraph.start.balance + Math.max(1e-12, activeGraph.start.balance * 1e-9)) {
      allocationMessage(activeGraph, requests, new Map(), `Суммарный вход ${fmt(totalInput)} ${activeGraph.start.asset} превышает баланс исходного узла ${fmt(activeGraph.start.balance)} ${activeGraph.start.asset}.`);
      setStatus('Allocation отклонена: превышен начальный баланс.', 'error'); return;
    }
    let allocation;
    try { allocation = simulateJointAllocation(activeGraph, requests); }
    catch (error) { allocationMessage(activeGraph, requests, new Map(), error.message || 'Не удалось посчитать общие потоки.'); setStatus(error.message || 'Allocation отклонена.', 'error'); return; }
    const selected = allocation.allocations;
    const capacityUsage = allocation.capacityUsage;
    const overages = [...capacityUsage].filter(([, use]) => use.total > use.capacity + Math.max(1e-12, use.capacity * 1e-9));
    if (overages.length) {
      const detail = overages.map(([id, use]) => `${id}: ${fmt(use.total)} > ${fmt(use.capacity)}`).join('; ');
      allocationMessage(activeGraph, selected, capacityUsage, `Совокупная нагрузка превысила общую ёмкость: ${detail}. Уменьшите allocation и повторите расчёт.`);
      setStatus('Allocation отклонена: есть shared edge capacity overage.', 'error'); return;
    }
    allocationMessage(activeGraph, selected, capacityUsage);
    const report = {
      schema_version: '1.0.0', generated_at: new Date().toISOString(),
      model: 'user-supplied-linear-impact-paper-graph', execution: false, market_data: 'user-supplied-only',
      provenance: { source_sha256: null, report_sha256: null, digest_scope: 'source hash covers exact input JSON bytes; report hash covers the JSON report with provenance.report_sha256 set to null', signature: false },
      allocation_status: 'within_user_supplied_constraints',
      assumptions: [
        'edge output = input × user rate × (1 − fee_bps/10000) × max(0, 1 − impact_bps/10000 × input/capacity)',
        'shared edge impact is calculated from aggregate input across all selected routes; capacity is also checked against aggregate input',
        'a route group is rejected if total starting allocation exceeds start_amount or initial node balance',
        'settlement arrival day = max(previous arrival day + edge settlement_days, destination node settlement_day)',
        'only the initial balance and user-supplied per-edge capacities are checked; intermediate balances, venue calendars and reconciliation are not modeled',
        'no external fees, tax, latency, MEV, market data validation, account authorization, or execution'
      ],
      request: JSON.parse(inputEl.value),
      shared_impact_iterations: allocation.iterations,
      allocations: selected.map((allocation) => ({
        node_path: allocation.route.nodes, edge_path: allocation.edges,
        input_amount: allocation.inputAmount, final_amount: allocation.finalAmount,
        modeled_token_delta: allocation.delta, settlement_days: allocation.elapsedDays
      })),
      aggregate_edge_capacity: [...capacityUsage].map(([edge_id, use]) => ({ edge_id, total_input: use.total, capacity: use.capacity }))
    };
    if (globalThis.crypto?.subtle) {
      try {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sourceText));
        if (runGraphRevision !== graphRevision || runAllocationRevision !== allocationRevision || sourceText !== inputEl.value) return;
        report.provenance.source_sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
        const reportDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(report)));
        if (runGraphRevision !== graphRevision || runAllocationRevision !== allocationRevision || sourceText !== inputEl.value) return;
        report.provenance.report_sha256 = Array.from(new Uint8Array(reportDigest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      } catch (_) {
        if (runGraphRevision !== graphRevision || runAllocationRevision !== allocationRevision || sourceText !== inputEl.value) return;
      }
    }
    latestReport = report;
    exportButton.disabled = false;
    setStatus(`Совместная allocation прошла проверку: ${selected.length} маршрута, ${capacityUsage.size} общих ёмкостей. ${report.provenance.report_sha256 ? 'Fingerprint входа и отчёта включены.' : 'Fingerprint недоступен в этом браузере.'} Это только расчёт пользовательских допущений.`, 'success');
  }

  function simulate() {
    exportButton.disabled = true;
    allocateButton.disabled = true;
    latestReport = null;
    activeGraph = null; activeSearch = null;
    try {
      const graph = validate(inputEl.value);
      const search = findRoutes(graph);
      activeGraph = graph; activeSearch = search;
      const validRoutes = renderRoutes(graph, search);
      setStatus(`Локальный поиск завершён: ${search.routes.length} возвратных маршрута, ${validRoutes.length} в settlement horizon. Назначьте budget нескольким сценариям, затем проверьте общую ёмкость.`, 'success');
    } catch (error) {
      $('metrics').querySelectorAll('.ag-metric strong').forEach((el) => { el.textContent = '—'; });
      resultEl.className = 'ag-empty';
      resultEl.textContent = 'Результаты не рассчитаны. Проверьте входные данные.';
      setStatus(error.message || 'Не удалось построить граф.', 'error');
    }
  }

  $('simulate').addEventListener('click', simulate);
  allocateButton.addEventListener('click', allocateRoutes);
  $('sample').addEventListener('click', () => { inputEl.value = JSON.stringify(sample, null, 2); simulate(); });
  exportButton.addEventListener('click', () => {
    if (!latestReport) return;
    const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(latestReport, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'algorithmic-graph-paper-report.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  });

  inputEl.value = JSON.stringify(sample, null, 2);
  simulate();
})();
