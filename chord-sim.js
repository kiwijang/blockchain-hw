// Chord 參數
console.log('模擬 Chord 分布式哈希表');
const n = 10000; // 節點數
const numKList = Array.from({ length: 10 }, (_, i) => (i + 1) * 10 * n); // 10n, 20n, ..., 100n
const m = 32; // 32-bit key space
const SEARCH_TIMES = 1_000_000;

function randomIDs(count, max) {
  const set = new Set();
  while (set.size < count) set.add(Math.floor(Math.random() * max));
  return Array.from(set).sort((a, b) => a - b);
}

// 計算每個節點負責的 key 數量
function calcKeyDist(nodeIDs, numK) {
  console.log(`計算每個節點負責的 key 數量分布 (numK=${numK})...`);
  // 將進度訊息 append 到 #log
  const logDiv = document.getElementById('log');
  if (logDiv) {
    logDiv.innerHTML += `計算每個節點負責的 key 數量分布 (numK=${numK})...<br>`;
  }
  const keys = randomIDs(numK, 2 ** m);
  const counts = Array(nodeIDs.length).fill(0);
  for (let k of keys) {
    // 找到第一個 >= k 的 node，若沒有則回到第一個
    let idx = nodeIDs.findIndex((id) => id >= k);
    if (idx === -1) idx = 0;
    counts[idx]++;
  }
  return counts;
}

// 建立 finger table
function buildFingerTable(nodeIDs) {
  console.log('建立 finger table...');
  // 將進度訊息 append 到 #log
  const logDiv = document.getElementById('log');
  if (logDiv) {
    logDiv.innerHTML += `建立 finger table...<br>`;
  }
  // finger[i][j]: node i 的第 j 個 finger 指向哪個 node index
  const finger = [];
  for (let i = 0; i < nodeIDs.length; i++) {
    const table = [];
    for (let k = 0; k < m; k++) {
      const id = (nodeIDs[i] + 2 ** k) % 2 ** m;
      let idx = nodeIDs.findIndex((nid) => nid >= id);
      if (idx === -1) idx = 0;
      table.push(idx);
    }
    finger.push(table);
  }
  return finger;
}

// 模擬搜尋，回傳 hops 分布
function simulateSearch(nodeIDs, finger, times) {
  console.log(`模擬搜尋 ${times} 次...`);
  // 將進度訊息 append 到 #log
  const logDiv = document.getElementById('log');
  if (logDiv) {
    logDiv.innerHTML += `模擬搜尋 ${times} 次...`;
  }
  const hops = Array(m).fill(0);
  for (let t = 0; t < times; t++) {
    let cur = Math.floor(Math.random() * nodeIDs.length),
      count = 0;
    const key = Math.floor(Math.random() * 2 ** m);
    while (true) {
      if (
        (cur === 0 &&
          (key < nodeIDs[0] || key >= nodeIDs[nodeIDs.length - 1])) ||
        (key >= nodeIDs[cur - 1] && key < nodeIDs[cur])
      )
        break;
      let next = cur;
      for (let k = m - 1; k >= 0; k--) {
        const fid = nodeIDs[finger[cur][k]];
        if (
          (nodeIDs[cur] < key && fid > nodeIDs[cur] && fid <= key) ||
          (nodeIDs[cur] > key && (fid > nodeIDs[cur] || fid <= key))
        ) {
          next = finger[cur][k];
          break;
        }
      }
      if (next === cur) break;
      cur = next;
      count++;
      if (count >= m - 1) break;
    }
    hops[count]++;
  }
  return hops.map((h) => h / times);
}

////////////////// 可視化相關 /////////////////
let keyDistChartInstance = null;
let hopDistChartInstance = null;

function plotKeyDist(stats) {
  // console.log('每節點負責的 key 數量分布:', stats);
  const ctx = document.getElementById('keyDistChart').getContext('2d');
  if (keyDistChartInstance) keyDistChartInstance.destroy();
  keyDistChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: stats.numK,
      datasets: [
        { label: '最小值', data: stats.min, borderColor: 'red', fill: false },
        {
          label: '中位數',
          data: stats.median,
          borderColor: 'blue',
          fill: false,
        },
        { label: '最大值', data: stats.max, borderColor: 'green', fill: false },
      ],
    },
    options: {
      responsive: false,
      plugins: { title: { display: true, text: '每節點負責的 key 數量分布' } },
    },
  });
}

function plotHopDist(hops) {
  const ctx = document.getElementById('hopDistChart').getContext('2d');
  if (hopDistChartInstance) hopDistChartInstance.destroy();
  hopDistChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: hops.map((_, i) => i),
      datasets: [{ label: '比例', data: hops, backgroundColor: 'orange' }],
    },
    options: {
      responsive: false,
      plugins: { title: { display: true, text: '搜尋所需 hops 分布' } },
    },
  });
}

// 插入/移除 Loading 動畫
function showLoading() {
  let loading = document.getElementById('loadingSpinner');
  if (!loading) {
    loading = document.createElement('div');
    loading.id = 'loadingSpinner';
    loading.style.position = 'fixed';
    loading.style.top = '0';
    loading.style.left = '0';
    loading.style.width = '100vw';
    loading.style.height = '100vh';
    loading.style.background = 'rgba(255,255,255,0.7)';
    loading.style.display = 'flex';
    loading.style.alignItems = 'center';
    loading.style.justifyContent = 'center';
    loading.style.zIndex = '9999';
    loading.innerHTML =
      '<div style="border: 8px solid #f3f3f3; border-top: 8px solid #3498db; border-radius: 50%; width: 60px; height: 60px; animation: spin 1s linear infinite;"></div>' +
      '<style>@keyframes spin {0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}</style>' +
      '<div style="margin-left:20px;font-size:1.5em;">Loading...</div>';
    document.body.appendChild(loading);
  } else {
    loading.style.display = 'flex';
  }
}

function hideLoading() {
  const loading = document.getElementById('loadingSpinner');
  const logDiv = document.getElementById('log');
  if (loading) loading.style.display = 'none';
  if (logDiv) logDiv.style.display = 'none';
}

// 畫面顯示邏輯（只顯示 key, finger table, 搜尋過程）
function renderChordInfoDuringLoading(
  nodeIDs,
  keys,
  finger,
  searchSteps,
  startIdx,
  searchKey,
) {
  let infoDiv = document.getElementById('infoArea');
  let html = '';
  html += `<h3>前 20 個節點 ID</h3><div style="max-width:700px;word-break:break-all;">${nodeIDs.slice(0, 20).join(', ')}${nodeIDs.length > 20 ? ' ...' : ''}</div>`;
  html += `<h3>前 20 個 key</h3><div style="max-width:700px;word-break:break-all;">${keys.slice(0, 20).join(', ')}${keys.length > 20 ? ' ...' : ''}</div>`;
  // finger table
  html += '<h3>前 10 個節點的 finger table</h3>';
  html += '<table border="1" style="font-size:0.9em"><tr><th>Node</th>';
  for (let k = 0; k < Math.min(5, finger[0].length); k++)
    html += `<th>finger[${k}]</th>`;
  html += '</tr>';
  for (let i = 0; i < Math.min(10, nodeIDs.length); i++) {
    html += `<tr><td>${nodeIDs[i]}</td>`;
    for (let k = 0; k < Math.min(5, finger[i].length); k++) {
      html += `<td>${nodeIDs[finger[i][k]]}</td>`;
    }
    html += '</tr>';
  }
  html += '</table>';
  // 搜尋過程
  html += `<h3>搜尋過程（詳細步驟）</h3>`;
  html += `<b>起點節點:</b> ${nodeIDs[startIdx]}<br><b>目標 key:</b> ${searchKey}<br><ol>`;
  for (const step of searchSteps) {
    if (step.type === 'current') html += `<li>目前節點: ${step.node}</li>`;
    else if (step.type === 'finger')
      html += `<li>跳 finger[${step.k}] → ${step.to}</li>`;
    else if (step.type === 'found')
      html += `<li><b>找到負責 key 的節點: ${step.node}</b></li>`;
    else if (step.type === 'end') html += `<li>無法再跳，結束</li>`;
    else if (step.type === 'maxhop') html += `<li>超過最大 hops，結束</li>`;
  }
  html += '</ol>';
  infoDiv.innerHTML = html;
}
///////////////////////////////////////////////

// 回傳搜尋過程步驟陣列
function getSearchProcessSteps(nodeIDs, finger, startIdx, key) {
  const steps = [];
  let cur = startIdx,
    count = 0;
  while (true) {
    steps.push({ type: 'current', node: nodeIDs[cur] });
    if (
      (cur === 0 && (key < nodeIDs[0] || key >= nodeIDs[nodeIDs.length - 1])) ||
      (key >= nodeIDs[cur - 1] && key < nodeIDs[cur])
    ) {
      steps.push({ type: 'found', node: nodeIDs[cur] });
      break;
    }
    let next = cur;
    for (let k = m - 1; k >= 0; k--) {
      const fid = nodeIDs[finger[cur][k]];
      if (
        (nodeIDs[cur] < key && fid > nodeIDs[cur] && fid <= key) ||
        (nodeIDs[cur] > key && (fid > nodeIDs[cur] || fid <= key))
      ) {
        next = finger[cur][k];
        steps.push({ type: 'finger', k, to: nodeIDs[next] });
        break;
      }
    }
    if (next === cur) {
      steps.push({ type: 'end' });
      break;
    }
    cur = next;
    count++;
    if (count >= m - 1) {
      steps.push({ type: 'maxhop' });
      break;
    }
  }
  return steps;
}

// 主流程
async function runSimulation() {
  showLoading();
  try {
    console.log('開始模擬...');
    // 將進度訊息 append 到 #log
    const logDiv = document.getElementById('log');
    if (logDiv) {
      logDiv.innerHTML += `開始模擬...<br>`;
    }
    // 產生節點
    const nodeIDs = randomIDs(n, 2 ** m);
    // 產生一組 key
    const keys = randomIDs(numKList[0], 2 ** m);
    // finger table
    const finger = buildFingerTable(nodeIDs);
    // 搜尋過程
    const startIdx = Math.floor(Math.random() * nodeIDs.length);
    const searchKey = Math.floor(Math.random() * 2 ** m);
    const searchSteps = getSearchProcessSteps(
      nodeIDs,
      finger,
      startIdx,
      searchKey,
    );
    // 先顯示 key、finger table、搜尋過程
    renderChordInfoDuringLoading(
      nodeIDs,
      keys,
      finger,
      searchSteps,
      startIdx,
      searchKey,
    );

    // (a) key 分布
    const stats = { numK: [], min: [], median: [], max: [] };
    for (let numK of numKList) {
      const counts = calcKeyDist(nodeIDs, numK);
      counts.sort((a, b) => a - b);
      stats.numK.push(numK);
      stats.min.push(counts[0]);
      stats.median.push(counts[Math.floor(counts.length / 2)]);
      stats.max.push(counts[counts.length - 1]);
      await new Promise((r) => setTimeout(r, 10)); // 防止卡住UI
    }
    plotKeyDist(stats);

    // (b) hops 分布
    const hops = simulateSearch(nodeIDs, finger, SEARCH_TIMES);
    plotHopDist(hops);
  } finally {
    hideLoading();
  }
}
