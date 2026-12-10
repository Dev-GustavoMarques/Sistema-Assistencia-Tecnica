
/*
 * Leitor de dados de controles PlayStation (DualShock 4, DualSense, DualSense Edge)
 * via WebHID, adaptado do projeto DualShock Tools (MIT License, Copyright (c) 2024 the_al)
 * https://github.com/dualshock-tools/dualshock-tools.github.io
 *
 * Versão enxuta: só conecta, lê os dados abaixo, e fecha a conexão.
 * Sem UI, sem calibração, sem analytics (nenhum dado sai deste computador).
 * Exige: Chrome/Edge, servido por http://localhost ou https (não funciona em file://).
 * No GitHub Pages (https) funciona normalmente.
 */

const MODELOS = {
  0x05c4: "DualShock 4 (V1)",
  0x09cc: "DualShock 4 (V2)",
  0x0ce6: "DualSense",
  0x0df2: "DualSense Edge",
  0x0e45: "VR2 (esquerdo)",
  0x0e46: "VR2 (direito)",
};

const CORES_DS5 = {
  "00": "Branco", "01": "Preto Meia-Noite", "02": "Vermelho Cósmico", "03": "Rosa Nova",
  "04": "Roxo Galáctico", "05": "Azul Starlight", "06": "Camuflagem Cinza", "07": "Vermelho Vulcânico",
  "08": "Prata Sterling", "09": "Azul Cobalto", "10": "Verde-azulado Chroma", "11": "Índigo Chroma",
  "12": "Pérola Chroma", "13": "HyperPop Techno Red", "14": "HyperPop Remix Green", "15": "HyperPop Rhythm Blue",
  "30": "30º Aniversário",
};

function filtrosSuportados() {
  return Object.keys(MODELOS).map(pid => ({ vendorId: 0x054c, productId: Number(pid) }));
}

function dec2hex8(i) { return (i + 0x100).toString(16).substr(-2).toUpperCase(); }

function formatarMac(view, inicio) {
  const bytes = [];
  for (let i = 0; i < 6; i++) bytes.push(dec2hex8(view.getUint8(inicio + (5 - i), false)));
  return bytes.join(":");
}

function alocarRequisicao(device, reportId, dados) {
  const fr = device.collections?.[0]?.featureReports || [];
  const [report] = fr.find(e => e.reportId === reportId)?.items || [];
  const maxLen = report?.reportCount || dados.length;
  const len = Math.min(dados.length, maxLen);
  const saida = new Uint8Array(maxLen);
  saida.set(dados.slice(0, len));
  return saida;
}

async function enviarFeature(device, reportId, dados) {
  await device.sendFeatureReport(reportId, alocarRequisicao(device, reportId, dados));
}

async function receberFeature(device, reportId) {
  return await device.receiveFeatureReport(reportId);
}

// Usado por DualSense / DualSense Edge / VR2: lê blocos de informação do sistema
async function lerInfoSistema(device, base, num, tamanho) {
  await enviarFeature(device, 128, [base, num]);
  const view = await receberFeature(device, 129);
  if (view.getUint8(1) !== base || view.getUint8(2) !== num || view.getUint8(3) !== 2) return null;
  return new TextDecoder().decode(view.buffer.slice(4, 4 + tamanho));
}

function corDualSense(serial) {
  if (!serial || serial.length < 6) return "";
  return CORES_DS5[serial.slice(4, 6)] || "";
}

function placaDualSense(hwinfo) {
  const a = (hwinfo >> 8) & 0xff;
  if (a === 0x03) return "BDM-010";
  if (a === 0x04) return "BDM-020";
  if (a === 0x05) return "BDM-030";
  if (a === 0x06) return "BDM-040";
  if (a === 0x07 || a === 0x08) return "BDM-050";
  if (a === 0x09) return "BDM-060R";
  if (a === 0x11) return "BDM-060M";
  if (a === 0x13) return "BDM-060X";
  return "";
}

function placaDualShock4(hwVerMinor) {
  const a = hwVerMinor >> 8;
  if (a === 0x31) return "JDM-001";
  if (a === 0x43) return "JDM-011";
  if (a === 0x54) return "JDM-030";
  if (a >= 0x64 && a <= 0x74) return "JDM-040";
  if ((a > 0x80 && a < 0x84) || a === 0x93) return "JDM-020";
  if (a === 0xa4 || a === 0x90 || a === 0xa0) return "JDM-050";
  if (a === 0xb0) return "JDM-055 (Scuf?)";
  if (a === 0xb4) return "JDM-055";
  return "";
}

async function enderecoBluetoothDualSense(device) {
  await enviarFeature(device, 0x80, [9, 2]);
  const data = await receberFeature(device, 0x81);
  return formatarMac(data, 4);
}

async function lerDualShock4(device) {
  const serial = formatarMac(await receberFeature(device, 0x12), 1); // o "serial" exposto do DS4 é o endereço Bluetooth
  let modeloPlaca = "", enderecoBluetooth = serial; // no DS4, série e endereço Bluetooth são o mesmo dado
  try {
    const info = await receberFeature(device, 0xa3);
    if (info.buffer.byteLength >= 0x25) modeloPlaca = placaDualShock4(info.getUint16(0x23, true));
  } catch { /* alguns clones não respondem a este relatório; segue sem o modelo da placa */ }
  return { serial, cor: "", modeloPlaca, enderecoBluetooth };
}

async function lerDualSense(device, ehEdge) {
  const serial = await lerInfoSistema(device, 1, 19, 17);
  const cor = corDualSense(serial);
  let modeloPlaca = "";
  if (!ehEdge) {
    try {
      const info = await receberFeature(device, 0x20);
      if (info.buffer.byteLength === 64) modeloPlaca = placaDualSense(info.getUint32(24, true));
    } catch { /* segue sem o modelo da placa */ }
  }
  let enderecoBluetooth = "";
  try { enderecoBluetooth = await enderecoBluetoothDualSense(device); } catch { /* segue sem o endereço */ }
  return { serial, cor, modeloPlaca, enderecoBluetooth };
}

async function lerDados(device) {
  if (device.productId === 0x05c4 || device.productId === 0x09cc) return await lerDualShock4(device);
  if (device.productId === 0x0ce6) return await lerDualSense(device, false);
  if (device.productId === 0x0df2) return await lerDualSense(device, true);
  // VR2: só o serial (as demais informações não se aplicam a este acessório)
  const serial = await lerInfoSistema(device, 1, 19, 17);
  return { serial, cor: "", modeloPlaca: "", enderecoBluetooth: "" };
}

/**
 * Abre a janela de seleção do navegador, conecta o controle escolhido,
 * lê modelo, série, cor, modelo da placa e endereço Bluetooth (quando aplicável),
 * e fecha a conexão.
 * @returns {Promise<{modelo:string, serial:string, cor:string, modeloPlaca:string, enderecoBluetooth:string}>}
 */
export async function lerControleConectado() {
  if (!("hid" in navigator)) {
    throw new Error("Este navegador não tem suporte a WebHID. Use Chrome ou Edge.");
  }
  const dispositivos = await navigator.hid.requestDevice({ filters: filtrosSuportados() });
  if (!dispositivos.length) throw new Error("Nenhum controle selecionado.");
  const device = dispositivos[0];
  const modelo = MODELOS[device.productId] || "Controle desconhecido";
  try {
    if (!device.opened) await device.open();
    const dados = await lerDados(device);
    if (!dados.serial) throw new Error("Não foi possível ler o número de série deste controle.");
    return { modelo, serial: dados.serial, cor: dados.cor, modeloPlaca: dados.modeloPlaca, enderecoBluetooth: dados.enderecoBluetooth };
  } finally {
    if (device.opened) await device.close();
  }
}
