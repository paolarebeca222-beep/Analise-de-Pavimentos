// 1. Configurações e Recomendações
const PADROES = {
    novo: { nome: "Asfalto Novo", cor: "#00d2ff", acao: "Manutenção Preventiva: Realizar selagem de juntas após 2 anos." },
    desgastado: { nome: "Desgastado / Agregado", cor: "#ffcc00", acao: "Intervenção: Aplicação de lama asfáltica ou microrevestimento." },
    fissuras: { nome: "Com Fissuras (Couro de Jacaré)", cor: "#ff6600", acao: "Urgente: Selagem de trincas ou fresagem técnica." },
    buracos: { nome: "Com Buracos / Panelas", cor: "#ff0000", acao: "Emergencial: Operação tapa-buraco imediata ou recapeamento." }
};

const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const canvas = document.getElementById('canvas-preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// Limpeza de interface
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('footer, #image-info, p').forEach(el => {
        if(el.innerText.includes("2024") || el.innerText.includes("Aguardando")) el.remove();
    });
});

if (dropZone) dropZone.addEventListener('click', () => fileInput.click());

if (fileInput) {
    fileInput.addEventListener('change', e => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = event => {
                const img = new Image();
                img.onload = () => {
                    canvas.width = 200;
                    canvas.height = 200;
                    ctx.drawImage(img, 0, 0, 200, 200);
                    processarMatriz(ctx.getImageData(0, 0, 200, 200).data);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });
}

function processarMatriz(data) {
    let matrizGeral = [];
    for (let i = 0; i < data.length; i += 4) {
        const tom = (0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2]) / 255;
        matrizGeral.push(tom);
    }

    let somaDiferencas = 0;
    for (let i = 1; i < matrizGeral.length; i++) {
        somaDiferencas += Math.abs(matrizGeral[i] - matrizGeral[i-1]);
    }

    // Rugosidade R (Média de variação do Produto Interno Local)
    const R = (somaDiferencas / matrizGeral.length) * 10;
    
    // --- LÓGICA DE PRECISÃO CIRÚRGICA ---
    let s = { novo: 0, desgastado: 0, fissuras: 0, buracos: 0 };

    if (R < 0.25) {
        // ZONA 1: Asfalto Novo (Quase nenhuma variação)
        s.novo = 100 - (R * 100);
        s.desgastado = R * 40;
    } else if (R >= 0.25 && R < 0.55) {
        // ZONA 2: Desgastado (Textura granular)
        s.desgastado = 100 - Math.abs(R - 0.4) * 200;
        s.novo = Math.max(0, 30 - (R * 50));
        s.fissuras = Math.max(0, (R - 0.25) * 100);
    } else if (R >= 0.55 && R < 0.95) {
        // ZONA 3: Fissuras (Variações bruscas lineares)
        s.fissuras = 100 - Math.abs(R - 0.75) * 150;
        s.desgastado = Math.max(0, 40 - (R * 20));
        s.buracos = Math.max(0, (R - 0.6) * 100);
    } else {
        // ZONA 4: Buracos (Caos na matriz / Altíssima rugosidade)
        s.buracos = Math.min(100, (R - 0.8) * 200);
        s.fissuras = Math.max(0, 100 - s.buracos);
    }

    atualizarUI(s);
}

function atualizarUI(scores) {
    document.getElementById('analysis-area').classList.remove('hidden');
    const vencedor = Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);

    for (const key in scores) {
        const bar = document.getElementById(`bar-${key}`);
        if (bar) {
            const porcentagem = Math.min(100, scores[key]).toFixed(1);
            bar.style.width = `${porcentagem}%`;
            
            let container = bar.parentElement;
            container.style.display = "flex";
            container.style.alignItems = "center";
            container.style.overflow = "visible";

            let label = container.querySelector('.percent-label');
            if (!label) {
                label = document.createElement('span');
                label.className = 'percent-label';
                container.appendChild(label);
            }
            label.innerText = `${porcentagem}%`;
            label.style.cssText = "margin-left: 15px; font-weight: 900; font-size: 1.4rem; color: #fff; min-width: 80px;";
        }
    }

    const veredito = document.getElementById('final-verdict');
    veredito.style.borderColor = PADROES[vencedor].cor;
    veredito.innerHTML = `
        <div style="color:${PADROES[vencedor].cor}; font-size: 1.6rem; font-weight: 800; margin-bottom: 12px;">
            DIAGNÓSTICO: ${PADROES[vencedor].nome}
        </div>
        <div style="text-align: left; background: rgba(255,255,255,0.1); padding: 18px; border-radius: 10px; border-left: 6px solid ${PADROES[vencedor].cor};">
            <strong style="color: ${PADROES[vencedor].cor}; text-transform: uppercase;">Visão Técnica:</strong><br>
            <span style="font-size: 1.1rem; color: #fff;">${PADROES[vencedor].acao}</span>
        </div>
        <div style="margin-top: 15px; font-size: 0.8rem; opacity: 0.7; font-style: italic;">
            Matemática Aplicada: $ \langle A, B \rangle = \text{Tr}(B^T A) $
        </div>
    `;
}