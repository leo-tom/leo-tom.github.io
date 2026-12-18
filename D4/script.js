
// 射影後の2次元座標と、対応する射影前の4次元座標を指定します。
// vectors に要素を追加すると、すべてのベクトルが同時に遷移します。
// 以下の数値はサンプルです。射影方法に応じて対応する値に置き換えてください。
// 遷移中は2次元と4次元を別々に線形補間します（非線形射影では一致しない場合があります）。
const config = {
    vectors: [
        {
            name: '1',
            sname: '1',
            a: { point2d: { x: 3, y: 1 }, value4d: [3, 1, 2, 0] },
            b: { point2d: { x: -2, y: 3 }, value4d: [-2, 3, 0, 1] },
        },
        {
            name: '2',
            sname: '2',
            a: { point2d: { x: -2, y: -2 }, value4d: [-2, -2, 1, 3] },
            b: { point2d: { x: 2, y: -1 }, value4d: [2, -1, 3, 2] },
        },
    ],
    duration: 500, // 片道の遷移時間（ミリ秒）
    hold_a: 1,    // a側で停止する時間（ミリ秒）
    hold_b: 3000,    // b側で停止する時間（ミリ秒）
};

function value4DtoPoint2d(value4d) {
    const [x, y, z, w] = value4d;

    //if |x| and |y| are 1
    let base_vector = {x: x, y: y};
    let rotation = (z === 0 && w === 0 ? 0 : Math.atan(z / w)) * (Math.PI * 4);
    let scale = 1
    if(Math.abs(y) + Math.abs(z) === 2){
        base_vector = {x: y, y: z};
        scale = 0.8
        rotation = Math.PI / 3 + (x === 0 && w === 0 ? 0 : Math.atan(x / w)) * (Math.PI * 4);
    }else if(Math.abs(z) + Math.abs(w) === 2){
        base_vector = {x: z, y: w};
        scale = 0.6
        rotation = Math.PI / 5 + (x === 0 && y === 0 ? 0 : Math.atan(x / y)) * (Math.PI * 4);
    }
    const rotated_vector = {
        x: (base_vector.x * Math.cos(rotation) - base_vector.y * Math.sin(rotation)) * scale,
        y: (base_vector.x * Math.sin(rotation) + base_vector.y * Math.cos(rotation)) * scale
    };
    return rotated_vector;
}

function is4DVectorEqual(v1, v2) {
    return v1.every((value, index) => Math.abs(value - v2[index]) < 1e-10);
}

function initializeSimpleRoots() {
    updateVectors([
        {
            name: 'a1',
            sname: 'a1',
            a: { point2d: value4DtoPoint2d([1, -1, 0, 0]), value4d: [1, -1, 0, 0] },
            b: { point2d: value4DtoPoint2d([1, -1, 0, 0]), value4d: [1, -1, 0, 0] },
        },
        {
            name: 'a2',
            sname: 'a2',
            a: { point2d: value4DtoPoint2d([0, 1, -1, 0]), value4d: [0, 1, -1, 0] },
            b: { point2d: value4DtoPoint2d([0, 1, -1, 0]), value4d: [0, 1, -1, 0] },
        },
        {
            name: 'a3',
            sname: 'a3',
            a: { point2d: value4DtoPoint2d([0, 0, 1, -1]), value4d: [0, 0, 1, -1] },
            b: { point2d: value4DtoPoint2d([0, 0, 1, -1]), value4d: [0, 0, 1, -1] },
        },
        {
            name: 'a4',
            sname: 'a4',
            a: { point2d: value4DtoPoint2d([0, 0, 1, 1]), value4d: [0, 0, 1, 1] },
            b: { point2d: value4DtoPoint2d([0, 0, 1, 1]), value4d: [0, 0, 1, 1] },
        }
    ]);
}

function generateRootSystem1(){
    let vectors = config.vectors.slice();
    for(let i = 0;i < config.vectors.length;i++){
        const vector = config.vectors[i];
        const negative_b = vector.b.value4d.map(value => -value);
        if (config.vectors.every(v => !is4DVectorEqual(negative_b, v.b.value4d))) {
            vectors.push({
                name: `-${vector.name}`,
                sname: `-${vector.sname}`,
                a: { point2d: value4DtoPoint2d(vector.b.value4d), value4d: vector.b.value4d },
                b: { point2d: value4DtoPoint2d(negative_b), value4d: negative_b },
            });
        }
    }
    updateVectors(vectors);
}

function RefrectByRoot(root4d_vector){
    const root4d = root4d_vector.b.value4d;
    let vectors = config.vectors.slice();
    for(let i = 0;i < config.vectors.length;i++){
        const vector = config.vectors[i];
        //vectors.push(config.vectors[i]);
        const dot_product = vector.b.value4d.reduce((sum, value, index) => sum + value * root4d[index], 0);
        const root4d_norm_squared = root4d.reduce((sum, value) => sum + value * value, 0);
        const reflected_b = vector.b.value4d.map((value, index) => value - 2 * dot_product / root4d_norm_squared * root4d[index]);
        if(config.vectors.every(v => !is4DVectorEqual(reflected_b, v.b.value4d))){
            vectors.push({
                name: `${vector.name} reflected by ${root4d_vector.name}`,
                sname: `s_{${root4d_vector.sname}}(${vector.sname})`,
                a: { point2d: value4DtoPoint2d(vector.b.value4d), value4d: vector.b.value4d },
                b: { point2d: value4DtoPoint2d(reflected_b), value4d: reflected_b },
            });
        }
    }
    updateVectors(vectors);
}


const svgNS = 'http://www.w3.org/2000/svg';
const htmlNS = 'http://www.w3.org/1999/xhtml';
const graph = document.getElementById('graph');
const grid = document.getElementById('grid');
const axes = document.getElementById('axes');
const guides = document.getElementById('guides');
const vectorLabels = document.getElementById('vector-labels');
const markers = document.getElementById('markers');
const vectorsLayer = document.getElementById('vectors');
const origin = document.getElementById('origin');
const values = document.getElementById('vector-values');
const tooltip = document.getElementById('vector-tooltip');
const graphWrap = document.querySelector('.graph-wrap');
// SVG内の座標は表示ピクセルではなくviewBoxの座標系で指定します。
const graphPadding = 30;
const vectorPadding = 25;
let center;
const colors = ['#d5ff80', '#b69cff', '#ffcc75', '#75d9cf', '#ff99b1', '#a8c9ff'];

// 更新時にすべてのベクトルに合わせて再計算します。
let scale = 1;
const toScreen = ({ x, y }) => ({ x: center.x + x * scale, y: center.y - y * scale });
const format = n => Number(n.toPrecision(10)).toString();
const vectorText = v => `(${format(v.x)}, ${format(v.y)})`;
const formatCurrent = format;

function element(parent, name, attributes, text) {
    const node = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
}

function drawAxes(step) {
const viewBox = graph.viewBox.baseVal;
const left = viewBox.x + graphPadding;
const right = viewBox.x + viewBox.width - graphPadding;
const top = viewBox.y + graphPadding;
const bottom = viewBox.y + viewBox.height - graphPadding;
const horizontalTicks = Math.floor((right - center.x) / (step * scale));
const verticalTicks = Math.floor((bottom - center.y) / (step * scale));
for (let i = -horizontalTicks; i <= horizontalTicks; i++) {
    const x = center.x + i * step * scale;
    element(grid, 'line', { x1: x, y1: top, x2: x, y2: bottom, class: 'grid-line' });
    if (i !== 0) element(axes, 'text', { x, y: center.y + 20, class: 'tick', 'text-anchor': 'middle' }, format(i * step));
}
for (let i = -verticalTicks; i <= verticalTicks; i++) {
    const y = center.y - i * step * scale;
    element(grid, 'line', { x1: left, y1: y, x2: right, y2: y, class: 'grid-line' });
    if (i !== 0) element(axes, 'text', { x: center.x - 12, y: y + 4, class: 'tick', 'text-anchor': 'end' }, format(i * step));
}
element(axes, 'line', { x1: left, y1: center.y, x2: right, y2: center.y, class: 'axis-line' });
element(axes, 'line', { x1: center.x, y1: bottom, x2: center.x, y2: top, class: 'axis-line' });
element(axes, 'text', { x: right - 9, y: center.y - 12, class: 'axis-label' }, 'x');
element(axes, 'text', { x: center.x + 12, y: top + 12, class: 'axis-label' }, 'y');
element(axes, 'text', { x: center.x - 12, y: center.y + 20, class: 'tick', 'text-anchor': 'end' }, '0');
origin.setAttribute('cx', center.x);
origin.setAttribute('cy', center.y);
}

let activeVector = null;
let pointerPosition = null;
let displayedVectors = [];
let mathJaxNodes = [];

function typesetMathJaxNodes() {
    if (!window.MathJax?.typesetPromise || mathJaxNodes.length === 0) return;
    window.MathJax.typesetPromise(mathJaxNodes).catch(error => {
        console.error('MathJaxでラベルを描画できませんでした', error);
    });
}

function createDisplayedVectors() {
return config.vectors.map((vector, index) => {
    //const color = colors[index % colors.length];
    const BASE = vector.b.value4d[3] * 32 + 150;
    const R = vector.b.value4d[0] * 64 + BASE;
    const G = vector.b.value4d[1] * 64 + BASE;
    const B = vector.b.value4d[2] * 64 + BASE;
    const color = `rgb(${Math.round(R)}, ${Math.round(G)}, ${Math.round(B)})`;
    const label = String(vector.sname || vector.name);

    const marker = element(markers, 'marker', { id: `arrow-${index}`, viewBox: '0 0 12 12', refX: 10, refY: 6, markerWidth: 10, markerHeight: 10, orient: 'auto', markerUnits: 'userSpaceOnUse' });
    element(marker, 'path', { d: 'M 1 1 L 11 6 L 1 11 Z', fill: color });
    const group = element(vectorsLayer, 'g', { class: 'vector-group', tabindex: 0, role: 'group', 'aria-describedby': 'vector-tooltip' });
    const line = element(group, 'line', { class: 'current-vector', stroke: color, 'marker-end': `url(#arrow-${index})` });
    const hitLine = element(group, 'line', { class: 'vector-hit' });
    const hitPoint = element(group, 'circle', { class: 'point-hit', r: 12 });
    const labelPosition = toScreen(vector.b.point2d);
    const labelWidth = 140;
    const labelGap = 8;
    const labelOnLeft = vector.b.point2d.x < 0;
    const labelForeignObject = element(vectorLabels, 'foreignObject', {
        x: labelPosition.x + (labelOnLeft ? -labelWidth - labelGap : labelGap),
        y: labelPosition.y - Math.round(vector.b.point2d.y * 20) - 18,
        width: labelWidth,
        height: 40,
        class: 'vector-math-label',
    });
    const labelMath = document.createElementNS(htmlNS, 'span');
    labelMath.className = 'vector-math-content';
    labelMath.style.color = color;
    labelMath.style.textAlign = labelOnLeft ? 'right' : 'left';
    labelMath.textContent = `\\(${label}\\)`;
    labelForeignObject.appendChild(labelMath);
    mathJaxNodes.push(labelMath);

    const row = document.createElement('div');
    row.className = 'vector-value';
    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'vector-name';
    name.style.setProperty('--vector-color', color);
    name.textContent = '';
    const nameMath = document.createElement('span');
    nameMath.textContent = `\\(${label}\\)`;
    name.appendChild(nameMath);
    mathJaxNodes.push(nameMath);
    name.setAttribute('aria-label', `ルート ${label} で反射`);
    name.addEventListener('click', () => {
        RefrectByRoot(vector);
    });
    const value = document.createElement('span');
    value.textContent = `(${vector.b.value4d.map(n => (Math.abs(n) < 0.05 ? 0 : n).toFixed(1)).join(', ')})`;
    row.append(name, value);
    values.appendChild(row);

    const item = { vector, label, group, line, hitLine, hitPoint, point2d: vector.a.point2d, value4d: vector.a.value4d };
    group.addEventListener('pointerenter', event => {
        activeVector = item;
        pointerPosition = { x: event.clientX, y: event.clientY };
        updateTooltip();
    });
    group.addEventListener('pointermove', event => {
        pointerPosition = { x: event.clientX, y: event.clientY };
        if (activeVector === item) updateTooltip();
    });
    group.addEventListener('pointerleave', () => {
        if (activeVector === item && document.activeElement !== group) hideTooltip();
        else if (activeVector === item) { pointerPosition = null; updateTooltip(); }
    });
    group.addEventListener('focus', () => { activeVector = item; pointerPosition = null; updateTooltip(); });
    group.addEventListener('blur', () => { if (activeVector === item) hideTooltip(); });
    return item;
});
}

function hideTooltip() {
    activeVector = null;
    pointerPosition = null;
    tooltip.hidden = true;
}

function updateTooltip() {
    if (!activeVector) return;
    const { label, point2d, value4d } = activeVector;
    tooltip.replaceChildren();
    const title = document.createElement('div');
    title.className = 'tooltip-name';
    title.textContent = label;
    const two = document.createElement('div');
    two.textContent = `2D: (${[point2d.x, point2d.y].map(formatCurrent).join(', ')})`;
    const four = document.createElement('div');
    four.textContent = `4D: (${value4d.map(formatCurrent).join(', ')})`;
    tooltip.append(title, two, four);
    tooltip.hidden = false;
    const bounds = graphWrap.getBoundingClientRect();
    const screenPoint = toScreen(point2d);
    const svgPoint = graph.createSVGPoint();
    svgPoint.x = screenPoint.x;
    svgPoint.y = screenPoint.y;
    const matrix = graph.getScreenCTM();
    const anchor = pointerPosition || (matrix ? svgPoint.matrixTransform(matrix) : { x: bounds.left, y: bounds.top });
    const x = Math.max(4, Math.min(anchor.x - bounds.left + 14, bounds.width - tooltip.offsetWidth - 8));
    const y = Math.max(4, Math.min(anchor.y - bounds.top + 14, bounds.height - tooltip.offsetHeight - 8));
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
}

function render(t) {
    const interpolate = (a, b) => a + (b - a) * t;
    for (const item of displayedVectors) {
        const { a, b } = item.vector;
        // 2次元座標と4次元座標をそれぞれ線形補間します。射影計算は行いません。
        item.point2d = { x: interpolate(a.point2d.x, b.point2d.x), y: interpolate(a.point2d.y, b.point2d.y) };
        item.value4d = a.value4d.map((value, i) => interpolate(value, b.value4d[i]));
        const point = toScreen(item.point2d);
        for (const line of [item.line, item.hitLine]) {
            line.setAttribute('x1', center.x);
            line.setAttribute('y1', center.y);
            line.setAttribute('x2', point.x);
            line.setAttribute('y2', point.y);
        }
        item.line.style.visibility = Math.hypot(item.point2d.x, item.point2d.y) < 1e-10 ? 'hidden' : 'visible';
        item.hitPoint.setAttribute('cx', point.x);
        item.hitPoint.setAttribute('cy', point.y);
        item.group.setAttribute('aria-label', `ベクトル ${item.label}、2次元 (${[item.point2d.x, item.point2d.y].map(formatCurrent).join(', ')})、4次元 (${item.value4d.map(formatCurrent).join(', ')})`);
    }
    updateTooltip();
}

// 動きを抑える設定の場合は終点を静止表示します。
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let animationEnabled = true;
let animationElapsed = 0;
let lastFrameTime;
let animationFrame;
function animate(time) {
    if (lastFrameTime !== undefined) animationElapsed += time - lastFrameTime;
    lastFrameTime = time;
    const cycle = config.hold_a + config.duration + config.hold_b + config.duration;
    const elapsed = animationElapsed % cycle;
    let t;
    if (elapsed < config.hold_a) t = 0;
    else if (elapsed < config.hold_a + config.duration) t = (elapsed - config.hold_a) / config.duration;
    else if (elapsed < config.hold_a + config.duration + config.hold_b) t = 1;
    else t = 1 - (elapsed - config.hold_a - config.duration - config.hold_b) / config.duration;
    render(t);
    if (animationEnabled && !motionPreference.matches) animationFrame = requestAnimationFrame(animate);
}
function updateMotion() {
    cancelAnimationFrame(animationFrame);
    lastFrameTime = undefined;
    if (motionPreference.matches) {
        render(1);
        return;
    }
    if (!animationEnabled) return;
    animationFrame = requestAnimationFrame(animate);
}

function warnReducedMotion() {
    window.alert('Animation is disabled because your device is set to reduce motion. Vectors are shown at their final positions. Open this page w/ your PC. That should fix it.\n\n「視差効果を減らす」設定が有効なため、アニメーションは表示されません。ベクトルは移動後の位置に表示されます。スマホじゃなくてPCで開いてくださいこのドパガキ野郎が');
}

const animationToggle = document.getElementById('toggle-animation');
const labelsToggle = document.getElementById('toggle-vector-labels');
animationToggle.addEventListener('click', () => {
    animationEnabled = !animationEnabled;
    animationToggle.setAttribute('aria-pressed', String(animationEnabled));
    animationToggle.textContent = `Animation: ${animationEnabled ? 'On' : 'Off'}`;
    updateMotion();
});
labelsToggle.addEventListener('click', () => {
    const visible = labelsToggle.getAttribute('aria-pressed') !== 'true';
    labelsToggle.setAttribute('aria-pressed', String(visible));
    labelsToggle.textContent = `Vector Labels: ${visible ? 'On' : 'Off'}`;
    vectorLabels.setAttribute('visibility', visible ? 'visible' : 'hidden');
});

// vector は { name, a: { point2d, value4d }, b: { point2d, value4d } } の配列。
// 呼び出すたびに目盛り・描画・アニメーションを新しい設定で作り直します。
function updateVectors(vector, duration = config.duration, hold_a = config.hold_a, hold_b = config.hold_b) {
    if (!Array.isArray(vector)) throw new TypeError('vector はベクトルの配列で指定してください');
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(hold_a) || hold_a < 0 || !Number.isFinite(hold_b) || hold_b < 0) {
        throw new RangeError('duration は正の数、hold_a と hold_b は0以上の有限な数で指定してください');
    }
    for (const [index, item] of vector.entries()) {
        for (const endpoint of ['a', 'b']) {
            const data = item?.[endpoint];
            if (!data || !Number.isFinite(data.point2d?.x) || !Number.isFinite(data.point2d?.y) ||
                !Array.isArray(data.value4d) || data.value4d.length !== 4 || !data.value4d.every(Number.isFinite)) {
                throw new TypeError(`vector[${index}].${endpoint} に有限な2次元座標と4次元座標を指定してください`);
            }
        }
    }

    cancelAnimationFrame(animationFrame);
    hideTooltip();
    config.vectors = vector;
    config.duration = duration;
    config.hold_a = hold_a;
    config.hold_b = hold_b;
    animationElapsed = 0;

    const maxComponent = Math.max(1, ...vector.flatMap(({ a, b }) => [
        Math.abs(a.point2d.x), Math.abs(a.point2d.y), Math.abs(b.point2d.x), Math.abs(b.point2d.y),
    ]));
    const rawStep = maxComponent / 3;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const step = [1, 2, 5, 10].find(n => n * magnitude >= rawStep) * magnitude;
    const extent = Math.ceil(maxComponent / step + 0.5) * step;
    const viewBox = graph.viewBox.baseVal;
    center = { x: viewBox.x + viewBox.width / 2, y: viewBox.y + viewBox.height / 2 };
    const availableRadius = Math.min(viewBox.width, viewBox.height) / 2 - graphPadding - vectorPadding;
    scale = availableRadius / extent;

    grid.replaceChildren();
    axes.replaceChildren();
    guides.replaceChildren();
    vectorLabels.replaceChildren();
    markers.replaceChildren();
    vectorsLayer.replaceChildren();
    window.MathJax?.typesetClear?.(mathJaxNodes);
    values.replaceChildren();
    mathJaxNodes = [];
    drawAxes(step);
    displayedVectors = createDisplayedVectors();
    typesetMathJaxNodes();
    render(0);
    updateMotion();
}
initializeSimpleRoots();
document.getElementById('simple-roots').addEventListener('click', initializeSimpleRoots);
document.getElementById('generate-negative-vectors').addEventListener('click', generateRootSystem1);
motionPreference.addEventListener('change', () => {
    updateMotion();
    if (motionPreference.matches) warnReducedMotion();
});
updateMotion();
if (motionPreference.matches) warnReducedMotion();