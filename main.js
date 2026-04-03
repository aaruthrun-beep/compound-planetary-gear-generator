/**
 * Differential Planetary Gearbox Calculator
 * Ported from Python implementation with UI integration
 */

const elements = {
    od: document.getElementById('od'),
    mtr: document.getElementById('mtr'),
    Mtr: document.getElementById('Mtr'),
    mt: document.getElementById('mt'),
    mm: document.getElementById('mm'),
    mp: document.getElementById('mp'),
    Mp: document.getElementById('Mp'),
    calculateBtn: document.getElementById('calculate-btn'),
    resultsContainer: document.getElementById('results-container'),
    resultsCount: document.getElementById('results-count'),
    statusMsg: document.getElementById('status-msg')
};

let calculationActive = false;

function isNearInt(x, tol = 0.01) {
    return Math.abs(Math.round(x) - x) < tol;
}

function createResultCard(res, index) {
    const card = document.createElement('div');
    card.className = 'result-card';
    card.style.animationDelay = `${index * 0.05}s`;
    
    card.innerHTML = `
        <div class="gr-value">
            <span>GR: ${res.gr.toFixed(4)}</span>
            <button class="btn-copy" title="Copy for CAD">📋 Copy</button>
        </div>
        <div class="gear-stats">
            <div class="stat-item">
                <span class="stat-label">Planets (np)</span>
                <span class="stat-value">${res.np}</span>
            </div>
            <div class="stat-divider" style="grid-column: span 2; height: 1px; background: rgba(255,255,255,0.05); margin: 5px 0;"></div>
            <div class="stat-item">
                <span class="stat-label">zr1 / zp1 / zs1</span>
                <span class="stat-value">${res.zr1} / ${res.zp1} / ${res.zs1}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">zr2 / zp2 / zs2</span>
                <span class="stat-value">${res.zr2} / ${res.zp2} / ${res.zs2}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Module 1 (m1)</span>
                <span class="stat-value">${res.m1.toFixed(3)}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Module 2 (m2)</span>
                <span class="stat-value">${res.m2.toFixed(3)}</span>
            </div>
        </div>
    `;

    // Copy event listener
    card.querySelector('.btn-copy').addEventListener('click', (e) => {
        e.stopPropagation();
        const text = `Gearbox Result #${index + 1}\nRatio: ${res.gr}\nPlanets: ${res.np}\nzr1: ${res.zr1}, zp1: ${res.zp1}, zs1: ${res.zs1}\nzr2: ${res.zr2}, zp2: ${res.zp2}, zs2: ${res.zs2}\nm1: ${res.m1.toFixed(4)}, m2: ${res.m2.toFixed(4)}`;
        navigator.clipboard.writeText(text);
        const btn = card.querySelector('.btn-copy');
        btn.innerText = '✅ Copied!';
        setTimeout(() => btn.innerText = '📋 Copy', 2000);
    });

    return card;
}

async function runCalculation() {
    if (calculationActive) return;
    
    const params = {
        od: parseFloat(elements.od.value),
        mtr: parseFloat(elements.mtr.value),
        Mtr: parseFloat(elements.Mtr.value),
        mt: parseInt(elements.mt.value),
        mm: parseFloat(elements.mm.value),
        mp: parseInt(elements.mp.value),
        Mp: parseInt(elements.Mp.value)
    };

    // Validation
    if (params.mp > params.Mp) {
        alert('Min planets cannot be greater than Max planets');
        return;
    }

    calculationActive = true;
    elements.calculateBtn.disabled = true;
    elements.calculateBtn.innerHTML = '<span class="icon">⌛</span> Calculating...';
    elements.resultsContainer.innerHTML = '';
    elements.resultsCount.innerText = '0';
    elements.statusMsg.innerText = 'Searching combinations...';

    const results = [];
    const startTime = performance.now();

    for (let np = params.mp; np <= params.Mp; np++) {
        for (let k = 0.1; k <= 5.0; k += 0.1) { // Optimized k range
            for (let zs1m = 1; zs1m < 80; zs1m++) {
                for (let zr1m = zs1m + 1; zr1m < 150; zr1m++) {
                    const zs1 = np * zs1m;
                    const zr1 = np * zr1m;
                    const zp1 = (zr1 - zs1) / 2;
                    
                    if (!Number.isInteger(zp1)) continue;
                    if (zp1 < params.mt || zs1 < params.mt) continue;
                    if (!((zr1 + zs1) % np === 0)) continue; // Assembly condition

                    const zr2_raw = zr1 * k + np;
                    const zp2_raw = zp1 * k;
                    
                    if (!isNearInt(zr2_raw) || !isNearInt(zp2_raw)) continue;
                    
                    const zr2 = Math.round(zr2_raw);
                    const zp2 = Math.round(zp2_raw);
                    const zs2 = zr2 - 2 * zp2;

                    if (zr2 < params.mt || zp2 < params.mt || zs2 < params.mt) continue;

                    const m1 = params.od / (zr1 + 2);
                    if (m1 < params.mm) continue;

                    const m2 = (m1 * (zp1 + zs1)) / (zp2 + zs2);
                    if (m2 < params.mm) continue;

                    const gr = 1 / ((1 - (zr1 * zp2) / (zr2 * zp1)) / (1 + (zr1 / zs1)));
                    
                    if (gr >= params.mtr && gr <= params.Mtr) {
                        results.push({
                            gr, np, zr1, zp1, zs1, zr2, zp2, zs2, m1, m2
                        });
                        if (results.length >= 100) break;
                    }
                }
                if (results.length >= 100) break;
            }
            if (Math.round(k * 10) % 5 === 0) {
                await new Promise(r => setTimeout(r, 0));
                elements.statusMsg.innerText = `Searching... (np=${np}, k=${k.toFixed(1)})`;
            }
            if (results.length >= 100) break;
        }
    }

    const duration = ((performance.now() - startTime) / 1000).toFixed(2);
    elements.statusMsg.innerText = `Finished in ${duration}s`;
    elements.resultsCount.innerText = results.length;
    
    if (results.length === 0) {
        elements.resultsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); margin-top: 2rem;">No valid combinations found.</p>';
    } else {
        results.forEach((res, i) => {
            const card = createResultCard(res, i);
            card.addEventListener('click', () => {
                document.querySelectorAll('.result-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                drawGearbox(res);
            });
            elements.resultsContainer.appendChild(card);
        });
        // Auto-draw first result
        drawGearbox(results[0]);
        document.querySelector('.result-card').classList.add('active');
    }

    calculationActive = false;
    elements.calculateBtn.disabled = false;
    elements.calculateBtn.innerHTML = '<span class="icon">⚙️</span> Calculate Combinations';
}

function drawGearbox(res) {
    const svg = document.getElementById('gear-svg');
    svg.innerHTML = '';
    
    const scale = 80 / (res.zr1 * res.m1 / 2 + res.m1); // Normalize to viewport
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `scale(${scale})`);
    svg.appendChild(g);

    const colors = {
        sun: '#ff9800',
        planet1: '#4caf50',
        planet2: '#2196f3',
        ring1: '#f44336',
        ring2: '#9c27b0'
    };

    // Draw Sun 1
    const sunGear = createGearSVG(res.zs1, res.m1, colors.sun, 'Sun');
    g.appendChild(sunGear);

    // Draw Planets
    res.np_nodes = [];
    const centerDist = (res.m1 * (res.zs1 + res.zp1)) / 2;
    for (let i = 0; i < res.np; i++) {
        const angle = (i * 2 * Math.PI) / res.np;
        const px = centerDist * Math.cos(angle);
        const py = centerDist * Math.sin(angle);
        
        const p_node = createGearSVG(res.zp1, res.m1, colors.planet1, `P1_${i}`);
        p_node.setAttribute("transform", `translate(${px},${py})`);
        res.np_nodes.push({ node: p_node, startAngle: angle });
        g.appendChild(p_node);
    }

    // Draw Ring 1 (Internal, Fixed) - Fixed position at 0,0
    g.appendChild(createGearSVG(res.zr1, res.m1, colors.ring1, 'Ring1', true));
    
    // Draw Ring 2 (Internal, Output)
    const ring2Node = createGearSVG(res.zr2, res.m2, colors.ring2, 'Ring2', true, 1.1);
    g.appendChild(ring2Node);

    // Animation Control
    let startTime = null;
    let animId = null;
    const animateBtn = document.getElementById('animate-btn');

    function animate(timestamp) {
        if (!startTime) startTime = timestamp;
        const progress = (timestamp - startTime) / 1000;
        
        // Sun rotation (Input)
        const sunDeg = progress * 90; // degrees per second
        sunGear.setAttribute("transform", `rotate(${sunDeg})`);
        
        // Carrier (Orbit) Speed
        // ω_carrier = ω_sun * [zs1 / (zs1 + zr1)]
        const carrierDeg = sunDeg * (res.zs1 / (res.zs1 + res.zr1));
        
        // Planet Absolute Rotation
        // ω_planet = ω_carrier * [1 - (zr1/zp1)]
        const planetDeg = carrierDeg * (1 - (res.zr1 / res.zp1));
        
        res.np_nodes.forEach((p_obj, i) => {
            const orbitAngle = (p_obj.startAngle * 180 / Math.PI) + carrierDeg;
            const centerDist = (res.m1 * (res.zs1 + res.zp1)) / 2;
            const px = centerDist * Math.cos(orbitAngle * Math.PI / 180);
            const py = centerDist * Math.sin(orbitAngle * Math.PI / 180);
            
            p_obj.node.setAttribute("transform", `translate(${px},${py}) rotate(${planetDeg})`);
        });

        // Ring 2 rotation (Output)
        // ω_output = ω_sun / gr
        const ring2Deg = sunDeg / res.gr;
        ring2Node.setAttribute("transform", `rotate(${ring2Deg})`);

        animId = requestAnimationFrame(animate);
    }

    animateBtn.onclick = () => {
        if (animId) {
            cancelAnimationFrame(animId);
            animId = null;
            animateBtn.innerText = '▶ Animate Mesh';
        } else {
            startTime = null;
            animate(performance.now());
            animateBtn.innerText = '⏹ Stop Animation';
        }
    };
}

function createGearSVG(teeth, module, color, id, isInternal = false, scaleFactor = 1) {
    const r_pitch = (teeth * module) / 2;
    const r_out = isInternal ? r_pitch - module : r_pitch + module;
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("data-id", id);
    
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", 0);
    circle.setAttribute("cy", 0);
    circle.setAttribute("r", r_pitch * scaleFactor);
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", color);
    circle.setAttribute("stroke-width", isInternal ? "2" : "1");
    circle.setAttribute("stroke-dasharray", "2,2");
    circle.setAttribute("opacity", "0.5");
    group.appendChild(circle);

    // Simplified Teeth (centered at 0,0)
    for (let i = 0; i < teeth; i++) {
        const angle = (i * 2 * Math.PI) / teeth;
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        const x1 = (r_pitch * 0.9) * Math.cos(angle);
        const y1 = (r_pitch * 0.9) * Math.sin(angle);
        const x2 = (r_out * 1.1) * Math.cos(angle);
        const y2 = (r_out * 1.1) * Math.sin(angle);
        
        line.setAttribute("x1", x1);
        line.setAttribute("y1", y1);
        line.setAttribute("x2", x2);
        line.setAttribute("y2", y2);
        line.setAttribute("stroke", color);
        line.setAttribute("stroke-width", "0.5");
        group.appendChild(line);
    }

    return group;
}

elements.calculateBtn.addEventListener('click', runCalculation);

// Trigger initial calculation
window.addEventListener('DOMContentLoaded', () => {
    // Optionally trigger once
    // runCalculation();
});
