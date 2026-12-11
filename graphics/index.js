if (typeof nodecg === 'undefined') {
	document.body.innerHTML =
		'<div style="color:#fff;background:#b3382c;padding:10px;font-family:sans-serif;font-size:14px;">' +
		'⚠️ No se pudo conectar con NodeCG en el graphic. Verifica que la URL de la fuente de navegador ' +
		'en OBS apunte a http://localhost:9090/bundles/marcador-balonmano/graphics/index.html' +
		'</div>';
	throw new Error('nodecg no está disponible en el graphic.');
}

const marcador = nodecg.Replicant('marcador');

const el = {
	root: document.getElementById('marcadorWrap'),
	marcador: document.getElementById('marcador'),
	centro: document.getElementById('centro'),
	homeLogo: document.getElementById('homeLogo'),
	awayLogo: document.getElementById('awayLogo'),
	homeBlock: document.getElementById('homeBlock'),
	awayBlock: document.getElementById('awayBlock'),
	homeName: document.getElementById('homeName'),
	awayName: document.getElementById('awayName'),
	periodo: document.getElementById('periodo'),
	tiempo: document.getElementById('tiempo'),
	homeScore: document.getElementById('homeScore'),
	awayScore: document.getElementById('awayScore'),
	goalWash: document.getElementById('goalWash'),
	washContent: document.getElementById('washContent'),
	washCrest: document.getElementById('washCrest'),
};

function pad(n) {
	return String(n).padStart(2, '0');
}

// Recuadro central adaptativo: en "Descanso" y "Final" muestra la palabra en
// lugar de un reloj parado. En el resto de periodos (incluido el final del
// 2ND, que se queda con su último valor del reloj) no cambia nada.
const CENTRO_WORDS = { Descanso: 'DESCANSO', Final: 'FINAL' };
let centroHeight = null;

function updateCentro(period, timer) {
	const word = CENTRO_WORDS[period];
	const clock = `${pad(timer.minutes)}:${pad(timer.seconds)}`;

	// Medimos una sola vez la altura del recuadro en modo normal (periodo +
	// reloj) para que, al mostrar solo una palabra, no se encoja.
	if (centroHeight === null) {
		el.centro.classList.remove('modo-texto');
		el.centro.style.minHeight = '';
		el.periodo.textContent = period;
		el.tiempo.textContent = clock;
		centroHeight = el.centro.offsetHeight || null;
	}

	if (word) {
		el.centro.classList.add('modo-texto');
		el.centro.style.minHeight = centroHeight ? centroHeight + 'px' : '';
		el.periodo.textContent = '';
		el.tiempo.textContent = word;
	} else {
		el.centro.classList.remove('modo-texto');
		el.centro.style.minHeight = '';
		el.periodo.textContent = period;
		el.tiempo.textContent = clock;
	}
}

// --- Ajuste de ancho de los bloques de nombre ---
// Nunca se corta un nombre: medimos el texto real de los dos equipos y les
// damos a ambos bloques el mismo ancho, el que necesite el nombre más largo.
// Solo si un nombre fuera extremadamente largo (más que MAX_BLOCK) se reduce
// un poco la letra como último recurso, en vez de cortar el texto.
const BASE_FONT = 40;
const LOGO_W = 140;
const GAP = 14;
const SIDE_PADDING = 52; // 2px del lado del escudo + 50px del lado del nombre
const MIN_BLOCK = 330;
const MAX_BLOCK = 640;

let measureCtx = null;
function measureTextWidth(text, fontPx) {
	if (!measureCtx) {
		measureCtx = document.createElement('canvas').getContext('2d');
	}
	measureCtx.font = `800 ${fontPx}px Arial, sans-serif`;
	return measureCtx.measureText(text || '').width;
}

function layoutTeamBlocks(homeName, awayName) {
	const extras = LOGO_W + GAP + SIDE_PADDING;
	const LETTER_SPACING = 1; // debe coincidir con el letter-spacing de .nombre en el CSS
	const SAFETY_MARGIN = 34; // margen extra para evitar cortes por redondeos de fuente

	function neededWidth(text) {
		const spacing = (text || '').length * LETTER_SPACING;
		return measureTextWidth(text, BASE_FONT) + spacing + extras + SAFETY_MARGIN;
	}

	let width = Math.min(MAX_BLOCK, Math.max(MIN_BLOCK, neededWidth(homeName), neededWidth(awayName)));

	// Si con el ancho máximo permitido igual no entra el texto, recién ahí
	// bajamos el tamaño de letra para las dos etiquetas (mantenidas iguales).
	let fontSize = BASE_FONT;
	const maxTextWidth = width - extras - SAFETY_MARGIN;
	[homeName, awayName].forEach((text) => {
		const spacing = (text || '').length * LETTER_SPACING;
		const w = measureTextWidth(text, fontSize) + spacing;
		if (w > maxTextWidth) {
			fontSize = Math.max(18, Math.floor(fontSize * (maxTextWidth / w)));
		}
	});

	return { width, fontSize };
}

// Calculamos el tono oscuro del degradé siempre a partir del color base,
// así nunca puede quedar desincronizado con un valor viejo guardado.
function darkenColor(hex, amount = 0.55) {
	let col = (hex || '#888888').replace('#', '');
	if (col.length === 3) col = col.split('').map((c) => c + c).join('');
	const num = parseInt(col, 16);
	const r = Math.max(0, Math.round(((num >> 16) & 0xff) * (1 - amount)));
	const g = Math.max(0, Math.round(((num >> 8) & 0xff) * (1 - amount)));
	const b = Math.max(0, Math.round((num & 0xff) * (1 - amount)));
	return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

let prevHomeScore = null;
let prevAwayScore = null;

const GOAL_ANIM_CLASSES = ['anim-bump', 'anim-flash', 'anim-slide', 'anim-glow', 'anim-tilt', 'anim-text'];
const WASH_DURATION = 2400;

function bumpNode(node) {
	node.classList.remove('anim-bump');
	void node.offsetWidth;
	node.classList.add('anim-bump');
	clearTimeout(node._bumpTimeout);
	node._bumpTimeout = setTimeout(() => node.classList.remove('anim-bump'), 200);
}

function playWash(side, teamColor, teamLogo, scoreNode, newScoreValue) {
	const marcadorWidth = el.marcador.getBoundingClientRect().width;
	const homeBlockWidth = el.homeBlock.getBoundingClientRect().width;
	const awayBlockWidth = el.awayBlock.getBoundingClientRect().width;

	el.goalWash.classList.remove('dir-right', 'dir-left');
	if (side === 'home') {
		// El rojo ya cubre el bloque local: el teñido arranca justo en ese
		// borde (con 2px de solape para que no quede ninguna franja visible)
		// y avanza hacia la derecha.
		el.goalWash.style.left = homeBlockWidth - 2 + 'px';
		el.goalWash.style.width = marcadorWidth - homeBlockWidth + 2 + 'px';
		el.goalWash.classList.add('dir-right');
	} else {
		el.goalWash.style.left = '0px';
		el.goalWash.style.width = marcadorWidth - awayBlockWidth + 2 + 'px';
		el.goalWash.classList.add('dir-left');
	}

	el.goalWash.style.setProperty('--wash-color', teamColor);
	el.washCrest.src = teamLogo || '';

	void el.goalWash.offsetWidth; // forzar reflow para poder re-disparar la animación

	el.washContent.classList.remove('active');
	void el.washContent.offsetWidth;
	el.washContent.classList.add('active');

	// Los escudos originales (el propio, que queda tapado por el teñido, y el
	// rival, que sobresale por arriba de la barra) se ocultan mientras dura
	// la animación para no duplicarse con el escudo grande que se muestra.
	// También se oculta el nombre del equipo que anotó, ya que su bloque
	// queda a la vista (sin tapar) durante el teñido.
	const scoringNameNode = side === 'home' ? el.homeName : el.awayName;
	el.homeLogo.classList.add('wash-hidden');
	el.awayLogo.classList.add('wash-hidden');
	scoringNameNode.classList.add('wash-hidden');

	// El número no suma el gol hasta el final, cuando el teñido se retrae y
	// vuelve a dejar ver el score: así el "bump" acompaña el momento exacto
	// en el que se suma el gol, no antes.
	clearTimeout(scoreNode._washRevealTimeout);
	scoreNode._washRevealTimeout = setTimeout(() => {
		scoreNode.textContent = newScoreValue;
		bumpNode(scoreNode);
		el.homeLogo.classList.remove('wash-hidden');
		el.awayLogo.classList.remove('wash-hidden');
		scoringNameNode.classList.remove('wash-hidden');
	}, WASH_DURATION - 150);

	clearTimeout(el.goalWash._goalAnimTimeout);
	el.goalWash._goalAnimTimeout = setTimeout(() => {
		el.goalWash.classList.remove('dir-right', 'dir-left');
		el.washContent.classList.remove('active');
	}, WASH_DURATION);
}

function playGoalAnimation(scoreNode, animName) {
	const anim = GOAL_ANIM_CLASSES.includes(`anim-${animName}`) ? animName : 'bump';
	const className = `anim-${anim}`;
	const target = scoreNode;

	target.classList.remove(className);
	void target.offsetWidth; // forzar reflow para poder re-disparar la animación
	target.classList.add(className);
	clearTimeout(target._goalAnimTimeout);
	target._goalAnimTimeout = setTimeout(
		() => {
			target.classList.remove(className);
		},
		anim === 'bump' ? 200 : 1500
	);
}

marcador.on('change', (newVal) => {
	if (!newVal || !newVal.home || !newVal.away || !newVal.timer) return;

	el.root.classList.toggle('oculto', !newVal.visible);

	// Ancho igual para ambos bloques, calculado según el nombre más largo
	const { width, fontSize } = layoutTeamBlocks(newVal.home.name, newVal.away.name);
	el.homeBlock.style.width = width + 'px';
	el.awayBlock.style.width = width + 'px';
	el.homeName.style.fontSize = fontSize + 'px';
	el.awayName.style.fontSize = fontSize + 'px';

	// Equipo local
	el.homeName.textContent = newVal.home.name;
	el.homeLogo.src = newVal.home.logo || '';
	el.homeLogo.style.transform = `scale(${newVal.home.logoScale || 1})`;
	el.homeBlock.style.setProperty('--home-color', newVal.home.color);
	el.homeBlock.style.setProperty('--home-dark', newVal.home.color2 || darkenColor(newVal.home.color));

	// Equipo visitante
	el.awayName.textContent = newVal.away.name;
	el.awayLogo.src = newVal.away.logo || '';
	el.awayLogo.style.transform = `scale(${newVal.away.logoScale || 1})`;
	el.awayBlock.style.setProperty('--away-color', newVal.away.color);
	el.awayBlock.style.setProperty('--away-dark', newVal.away.color2 || darkenColor(newVal.away.color));

	// Periodo y tiempo (o la palabra DESCANSO / FINAL)
	updateCentro(newVal.period, newVal.timer);

	// El cronómetro mide lo mismo que la zona numérica del marcador (los dos
	// recuadros de score juntos), y queda centrado y pegado justo debajo.
	const scoreWidth =
		el.homeScore.getBoundingClientRect().width + el.awayScore.getBoundingClientRect().width;
	el.centro.style.width = scoreWidth + 'px';

	const homeScored = prevHomeScore !== null && newVal.home.score > prevHomeScore;
	const awayScored = prevAwayScore !== null && newVal.away.score > prevAwayScore;

	// Con el teñido, el número no se actualiza ahora: se suma recién al
	// final de la animación (ver playWash). Con cualquier otra animación
	// (o sin gol), el score se refleja de inmediato como siempre.
	if (!(homeScored && newVal.goalAnimation === 'text')) {
		el.homeScore.textContent = newVal.home.score;
	}
	if (!(awayScored && newVal.goalAnimation === 'text')) {
		el.awayScore.textContent = newVal.away.score;
	}

	// Animación al cambiar el marcador
	if (homeScored) {
		if (newVal.goalAnimation === 'text') {
			playWash('home', newVal.home.color, newVal.home.logo, el.homeScore, newVal.home.score);
		} else {
			playGoalAnimation(el.homeScore, newVal.goalAnimation);
		}
	}
	if (awayScored) {
		if (newVal.goalAnimation === 'text') {
			playWash('away', newVal.away.color, newVal.away.logo, el.awayScore, newVal.away.score);
		} else {
			playGoalAnimation(el.awayScore, newVal.goalAnimation);
		}
	}
	prevHomeScore = newVal.home.score;
	prevAwayScore = newVal.away.score;
});
