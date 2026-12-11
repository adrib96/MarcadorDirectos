if (typeof nodecg === 'undefined') {
	document.getElementById('errorBanner').style.display = 'block';
	throw new Error(
		'El objeto global "nodecg" no existe. Este panel debe abrirse a través del servidor de NodeCG ' +
		'(http://localhost:9090), no como archivo local, y el bundle debe estar cargado correctamente.'
	);
}

const marcador = nodecg.Replicant('marcador');

const els = {
	visibleToggle: document.getElementById('visibleToggle'),
	quickModeToggle: document.getElementById('quickModeToggle'),

	homeName: document.getElementById('homeName'),
	homeColor: document.getElementById('homeColor'),
	homeColor2: document.getElementById('homeColor2'),
	homeColor2Clear: document.getElementById('homeColor2Clear'),
	homeColor2Hint: document.getElementById('homeColor2Hint'),
	homeLogoFile: document.getElementById('homeLogoFile'),
	homeLogoPreview: document.getElementById('homeLogoPreview'),
	homeLogoScale: document.getElementById('homeLogoScale'),
	homeLogoScaleValue: document.getElementById('homeLogoScaleValue'),
	homeLogoScaleReset: document.getElementById('homeLogoScaleReset'),
	homeScoreValue: document.getElementById('homeScoreValue'),
	homePlus: document.getElementById('homePlus'),
	homeMinus: document.getElementById('homeMinus'),
	homeLabel: document.getElementById('homeLabel'),

	awayName: document.getElementById('awayName'),
	awayColor: document.getElementById('awayColor'),
	awayColor2: document.getElementById('awayColor2'),
	awayColor2Clear: document.getElementById('awayColor2Clear'),
	awayColor2Hint: document.getElementById('awayColor2Hint'),
	awayLogoFile: document.getElementById('awayLogoFile'),
	awayLogoPreview: document.getElementById('awayLogoPreview'),
	awayLogoScale: document.getElementById('awayLogoScale'),
	awayLogoScaleValue: document.getElementById('awayLogoScaleValue'),
	awayLogoScaleReset: document.getElementById('awayLogoScaleReset'),
	awayScoreValue: document.getElementById('awayScoreValue'),
	awayPlus: document.getElementById('awayPlus'),
	awayMinus: document.getElementById('awayMinus'),
	awayLabel: document.getElementById('awayLabel'),

	periodSelect: document.getElementById('periodSelect'),
	goalAnimationSelect: document.getElementById('goalAnimationSelect'),

	timerMinutes: document.getElementById('timerMinutes'),
	timerSeconds: document.getElementById('timerSeconds'),
	timerToggle: document.getElementById('timerToggle'),
	timerReset: document.getElementById('timerReset'),
	matchReset: document.getElementById('matchReset'),
	pipButton: document.getElementById('pipButton'),
		qrButton: document.getElementById('qrButton'),
		qrCanvas: document.getElementById('qrCanvas'),
		qrContainer: document.getElementById('qrContainer'),
};

// Evita que al escribir en un input, el "change" del replicant te pise lo que estás tipeando
let typing = false;

function pad(n) {
	return String(n).padStart(2, '0');
}

function updateResetLabel() {
	els.timerReset.textContent = els.periodSelect.value === '2nd' ? '⟲ Reset a 30:00' : '⟲ Reset a 00:00';
}

marcador.on('change', (newVal) => {
	if (!newVal || !newVal.home || !newVal.away || !newVal.timer) return;

	els.visibleToggle.checked = !!newVal.visible;
	if (!userSetQuickMode) {
		els.quickModeToggle.checked = !!newVal.quickMode;
		document.body.classList.toggle('quick-mode', !!newVal.quickMode);
	}

	if (!typing) {
		els.homeName.value = newVal.home.name;
		els.awayName.value = newVal.away.name;
	}
	els.homeColor.value = newVal.home.color;
	els.awayColor.value = newVal.away.color;

	const homeColor2 = newVal.home.color2 || '';
	const awayColor2 = newVal.away.color2 || '';
	els.homeColor2.value = homeColor2 || newVal.home.color;
	els.awayColor2.value = awayColor2 || newVal.away.color;
	els.homeColor2Hint.textContent = homeColor2
		? `Usando este color (${homeColor2}) en el degradado.`
		: 'Sin elegir: se usa una versión oscura del color de arriba.';
	els.awayColor2Hint.textContent = awayColor2
		? `Usando este color (${awayColor2}) en el degradado.`
		: 'Sin elegir: se usa una versión oscura del color de arriba.';

	els.homeLogoPreview.src = newVal.home.logo || '';
	els.awayLogoPreview.src = newVal.away.logo || '';

	const homeLogoScale = typeof newVal.home.logoScale === 'number' ? newVal.home.logoScale : 1;
	const awayLogoScale = typeof newVal.away.logoScale === 'number' ? newVal.away.logoScale : 1;
	if (document.activeElement !== els.homeLogoScale) {
		els.homeLogoScale.value = homeLogoScale;
	}
	if (document.activeElement !== els.awayLogoScale) {
		els.awayLogoScale.value = awayLogoScale;
	}
	els.homeLogoScaleValue.textContent = Math.round(homeLogoScale * 100) + '%';
	els.awayLogoScaleValue.textContent = Math.round(awayLogoScale * 100) + '%';

	els.homeScoreValue.textContent = newVal.home.score;
	els.awayScoreValue.textContent = newVal.away.score;
	els.homeLabel.textContent = newVal.home.name || 'Local';
	els.awayLabel.textContent = newVal.away.name || 'Visitante';

	els.periodSelect.value = newVal.period;
	els.goalAnimationSelect.value = newVal.goalAnimation || 'bump';
	updateResetLabel();
	updateTimerInputLimits();

	if (!typing) {
		els.timerMinutes.value = newVal.timer.minutes;
		els.timerSeconds.value = pad(newVal.timer.seconds);
	}

	els.timerToggle.classList.toggle('running', !!newVal.timer.running);
	els.timerToggle.textContent = newVal.timer.running ? '⏸ Pausar' : '▶ Iniciar';
});

// ---- Visibilidad ----
els.visibleToggle.addEventListener('change', () => {
	if (!marcador.value) return;
	marcador.value.visible = els.visibleToggle.checked;
});

// ---- Modo rápido (solo marcador y cronómetro) ----
let userSetQuickMode = false;

function applyQuickMode(quick) {
	if (!marcador.value) return;
	marcador.value.quickMode = quick;
	els.quickModeToggle.checked = quick;
	document.body.classList.toggle('quick-mode', !!quick);
}

els.quickModeToggle.addEventListener('change', () => {
	userSetQuickMode = true;
	applyQuickMode(els.quickModeToggle.checked);
});

// Si la pantalla es estrecha, activar modo rápido automáticamente
// (solo si el usuario no lo ha tocado manualmente)
function updateQuickModeFromSize() {
	if (userSetQuickMode) return;
	const isNarrow = window.innerWidth < 640;
	applyQuickMode(isNarrow);
}

updateQuickModeFromSize();
window.addEventListener('resize', updateQuickModeFromSize);

// ---- Nombres ----
els.homeName.addEventListener('focus', () => (typing = true));
els.homeName.addEventListener('blur', () => (typing = false));
els.homeName.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.name = els.homeName.value;
});

els.awayName.addEventListener('focus', () => (typing = true));
els.awayName.addEventListener('blur', () => (typing = false));
els.awayName.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.name = els.awayName.value;
});

// ---- Colores ----
els.homeColor.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.color = els.homeColor.value;
});
els.awayColor.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.color = els.awayColor.value;
});

// ---- Segundo color (opcional) del degradado ----
els.homeColor2.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.color2 = els.homeColor2.value;
});
els.homeColor2Clear.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.color2 = '';
});
els.awayColor2.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.color2 = els.awayColor2.value;
});
els.awayColor2Clear.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.color2 = '';
});

// ---- Tamaño del escudo ----
els.homeLogoScale.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.logoScale = Number(els.homeLogoScale.value);
	els.homeLogoScaleValue.textContent = Math.round(Number(els.homeLogoScale.value) * 100) + '%';
});
els.homeLogoScaleReset.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.logoScale = 1;
});
els.awayLogoScale.addEventListener('input', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.logoScale = Number(els.awayLogoScale.value);
	els.awayLogoScaleValue.textContent = Math.round(Number(els.awayLogoScale.value) * 100) + '%';
});
els.awayLogoScaleReset.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.logoScale = 1;
});

// ---- Escudos (se guardan como base64 dentro del replicant, simple y portable) ----
function handleLogoFile(fileInput, team) {
	fileInput.addEventListener('change', () => {
		if (!marcador.value || !marcador.value[team]) return;
		const file = fileInput.files[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			marcador.value[team].logo = reader.result;
		};
		reader.readAsDataURL(file);
	});
}
handleLogoFile(els.homeLogoFile, 'home');
handleLogoFile(els.awayLogoFile, 'away');

// ---- Puntos ----
els.homePlus.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.home) return;
	marcador.value.home.score++;
});
els.homeMinus.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.home) return;
	if (marcador.value.home.score > 0) marcador.value.home.score--;
});
els.awayPlus.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.away) return;
	marcador.value.away.score++;
});
els.awayMinus.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.away) return;
	if (marcador.value.away.score > 0) marcador.value.away.score--;
});

// ---- Periodo ----
const PERIOD_START = { '1st': 0, '2nd': 30 };

els.periodSelect.addEventListener('change', () => {
	if (!marcador.value) return;
	const newPeriod = els.periodSelect.value;

	marcador.value.period = newPeriod;
	marcador.value.timer.running = false;

	// Al elegir manualmente 1st o 2nd, el reloj siempre arranca desde el
	// punto que corresponde a ese periodo (0 o 30), esté o no en marcha.
	if (Object.prototype.hasOwnProperty.call(PERIOD_START, newPeriod)) {
		marcador.value.timer.minutes = PERIOD_START[newPeriod];
		marcador.value.timer.seconds = 0;
	}

	updateResetLabel();
});

// ---- Animación de gol ----
els.goalAnimationSelect.addEventListener('change', () => {
	if (!marcador.value) return;
	marcador.value.goalAnimation = els.goalAnimationSelect.value;
});

// ---- Código QR para acceso rápido al panel ----
function generarQR(texto, canvas) {
	if (!canvas || typeof qrcode === 'undefined') return;

	canvas.width = canvas.height = 200;
	const ctx = canvas.getContext('2d');

	const qr = qrcode(0, 'L');
	qr.addData(texto);
	qr.make();

	const moduleCount = qr.getModuleCount();
	const size = canvas.width;
	const moduleSize = size / moduleCount;

	ctx.fillStyle = '#1c222b';
	ctx.fillRect(0, 0, size, size);

	ctx.fillStyle = '#c0392b';
	for (let row = 0; row < moduleCount; row++) {
		for (let col = 0; col < moduleCount; col++) {
			if (qr.isDark(row, col)) {
				ctx.fillRect(col * moduleSize, row * moduleSize, moduleSize, moduleSize);
			}
		}
	}
}

	let qrTimeout = null;

	els.qrButton.addEventListener('click', () => {
		if (!marcador.value) return;

		const url = 'http://192.168.1.136:9090/bundles/marcador-balonmano/dashboard/panel.html?standalone=true';
		const canvas = els.qrCanvas;
		const qrContainer = els.qrContainer;

		// Generar QR
		generarQR(url, canvas);

		// Mostrar u ocultar
		if (qrContainer.style.display === 'none' || !qrContainer.style.display) {
			qrContainer.style.display = 'block';
			if (qrTimeout) {
				clearTimeout(qrTimeout);
				qrTimeout = null;
			}
		} else {
			qrContainer.style.display = 'none';
		}
	});

	// Ocultar QR si se hace clic fuera
	document.addEventListener('click', (e) => {
		const container = els.qrContainer;
		const button = els.qrButton;
		if (e.target !== container && e.target !== button && e.target !== els.qrCanvas) {
			container.style.display = 'none';
		}
	});

// ---- Cronómetro ----
els.timerMinutes.addEventListener('focus', () => (typing = true));
els.timerSeconds.addEventListener('focus', () => (typing = true));
els.timerMinutes.addEventListener('blur', () => (typing = false));
els.timerSeconds.addEventListener('blur', () => (typing = false));

// Mismo tope que aplica el servidor: 30:00 en cualquier periodo salvo "2nd",
// que llega hasta 60:00. Se usa para no dejar poner el reloj a mano más
// allá del límite de su periodo.
function periodCap() {
	return marcador.value && marcador.value.period === '2nd' ? 60 : 30;
}

// Mantiene el atributo "max" del input sincronizado con el tope del periodo
// actual, así las flechitas del propio input tampoco pueden pasarse.
function updateTimerInputLimits() {
	els.timerMinutes.max = periodCap();
}

function clampTimerMinutes() {
	if (!marcador.value || !marcador.value.timer) return;
	const cap = periodCap();
	let minutes = Math.max(0, Math.floor(Number(els.timerMinutes.value) || 0));
	let seconds = marcador.value.timer.seconds;
	if (minutes >= cap) {
		minutes = cap;
		seconds = 0;
		els.timerSeconds.value = '00';
	}
	marcador.value.timer.minutes = minutes;
	marcador.value.timer.seconds = seconds;
	els.timerMinutes.value = minutes;
}

function clampTimerSeconds() {
	if (!marcador.value || !marcador.value.timer) return;
	const cap = periodCap();
	let seconds = Math.min(59, Math.max(0, Math.floor(Number(els.timerSeconds.value) || 0)));
	if (marcador.value.timer.minutes >= cap) {
		seconds = 0;
	}
	marcador.value.timer.seconds = seconds;
	els.timerSeconds.value = pad(seconds);
}

// 'input' cubre tanto escribir a mano como usar las flechitas del campo,
// para que el límite se respete en el momento, no recién al salir del campo.
els.timerMinutes.addEventListener('input', clampTimerMinutes);
els.timerMinutes.addEventListener('change', clampTimerMinutes);
els.timerSeconds.addEventListener('input', clampTimerSeconds);
els.timerSeconds.addEventListener('change', clampTimerSeconds);

els.timerToggle.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.timer) return;
	const timer = marcador.value.timer;

	// Pausar siempre está permitido.
	if (timer.running) {
		timer.running = false;
		return;
	}

	const period = marcador.value.period;
	const totalSeconds = timer.minutes * 60 + timer.seconds;

	// Desde el descanso, "reanudar" pasa directo al 2do tiempo desde 30:00.
	if (period === 'Descanso') {
		marcador.value.period = '2nd';
		timer.minutes = 30;
		timer.seconds = 0;
		timer.running = true;
		return;
	}

	// El partido ya terminó: no se puede reanudar.
	if (period === 'Final') {
		return;
	}

	// Si el 1er tiempo ya llegó a 30:00, arrancar pasa automáticamente al 2do.
	if (period === '1st' && totalSeconds >= 30 * 60) {
		marcador.value.period = '2nd';
		timer.minutes = 30;
		timer.seconds = 0;
		timer.running = true;
		return;
	}

	// Si el 2do tiempo ya llegó a 60:00, no se puede seguir: no hay 3er periodo.
	if (period === '2nd' && totalSeconds >= 60 * 60) {
		return;
	}

	// Caso normal: arrancar o reanudar dentro del periodo actual.
	timer.running = true;
});
els.timerReset.addEventListener('click', () => {
	if (!marcador.value || !marcador.value.timer) return;
	marcador.value.timer.running = false;
	if (els.periodSelect.value === '2nd') {
		marcador.value.timer.minutes = 30;
	} else {
		marcador.value.timer.minutes = 0;
	}
	marcador.value.timer.seconds = 0;
});

// ---- Reset completo del marcador ----
els.matchReset.addEventListener('click', () => {
	if (!marcador.value) return;
	if (!confirm('¿Resetear el marcador? Esto pone el resultado en 0-0, el periodo en 1st y el cronómetro en 00:00.')) {
		return;
	}
	marcador.value.home.score = 0;
	marcador.value.away.score = 0;
	marcador.value.period = '1st';
	marcador.value.timer.running = false;
	marcador.value.timer.minutes = 0;
	marcador.value.timer.seconds = 0;
});

// ---- Modo flotante (Document Picture-in-Picture) ----
// Abre una ventanita real, siempre-encima-de-todo (como el picture-in-picture
// de un video), con los controles imprescindibles: marcador y cronómetro.
// Solo disponible en navegadores basados en Chromium (Chrome/Edge) recientes.
let pipWindow = null;
let pipCleanup = null;

if ('documentPictureInPicture' in window) {
	els.pipButton.addEventListener('click', openFloatingPanel);
	if (window.self !== window.top) {
		// Estamos dentro de un iframe (el Workspace de NodeCG). El modo
		// flotante no puede iniciarse desde ahí; avisamos de antemano.
		els.pipButton.title =
			'Este panel está dentro del Workspace. Para usar el modo flotante, primero ábrelo en ' +
			'su propia ventana con el ícono de NodeCG para eso, en la cabecera del panel.';
	}
} else {
	els.pipButton.disabled = true;
	els.pipButton.textContent = '🗗 Modo flotante (necesita Chrome/Edge actualizado)';
	els.pipButton.title = 'Esta función usa la Document Picture-in-Picture API, disponible en Chrome/Edge recientes.';
}

async function openFloatingPanel() {
	if (pipWindow) {
		pipWindow.focus();
		return;
	}

	try {
		pipWindow = await documentPictureInPicture.requestWindow({ width: 300, height: 250 });
	} catch (err) {
		// Este panel está embebido en un iframe (el Workspace de NodeCG), y el
		// modo flotante solo puede iniciarse desde una ventana de nivel
		// superior. En vez de intentar armar la URL nosotros (NodeCG carga los
		// panels de formas que no siempre son una URL navegable directamente),
		// usamos la función nativa de NodeCG para esto: cada panel tiene un
		// ícono de "abrir en ventana independiente" en su propia cabecera
		// (junto al título "Panel de Control", arriba de todo). Esa ventana sí
		// es de nivel superior y ahí el modo flotante funciona.
		alert(
			'El modo flotante no puede iniciarse dentro del Workspace.\n\n' +
			'Busca el ícono de "abrir en ventana independiente" en la cabecera de este panel ' +
			'(junto a "Panel de Control", arriba de todo) y ábrelo ahí. ' +
			'Desde esa ventana propia, "Modo flotante" sí va a funcionar.'
		);
		return;
	}

	pipWindow.document.title = 'Marcador - Control rápido';
	pipWindow.document.body.style.cssText =
		'margin:0;padding:10px;background:#1a1f27;color:#fff;font-family:Segoe UI,Arial,sans-serif;';
	pipWindow.document.body.innerHTML = `
		<div style="display:flex;gap:8px;margin-bottom:8px;">
			<div style="flex:1;background:#262e38;border-radius:8px;padding:8px;text-align:center;border-bottom:3px solid #c0392b;">
				<div id="pipHomeLabel" style="font-size:11px;font-weight:bold;text-transform:uppercase;color:#9fb0c1;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Local</div>
				<div style="display:flex;align-items:center;justify-content:center;gap:8px;">
					<button id="pipHomeMinus" style="width:34px;height:34px;border-radius:8px;">−</button>
					<span id="pipHomeScore" style="font-size:26px;font-weight:bold;min-width:32px;display:inline-block;">0</span>
					<button id="pipHomePlus" style="width:34px;height:34px;border-radius:8px;">+</button>
				</div>
			</div>
			<div style="flex:1;background:#262e38;border-radius:8px;padding:8px;text-align:center;border-bottom:3px solid #3fae44;">
				<div id="pipAwayLabel" style="font-size:11px;font-weight:bold;text-transform:uppercase;color:#9fb0c1;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Visitante</div>
				<div style="display:flex;align-items:center;justify-content:center;gap:8px;">
					<button id="pipAwayMinus" style="width:34px;height:34px;border-radius:8px;">−</button>
					<span id="pipAwayScore" style="font-size:26px;font-weight:bold;min-width:32px;display:inline-block;">0</span>
					<button id="pipAwayPlus" style="width:34px;height:34px;border-radius:8px;">+</button>
				</div>
			</div>
		</div>
		<div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:8px;">
			<select id="pipPeriod" style="background:#1c222b;color:#fff;border:1px solid #3a4552;border-radius:4px;padding:4px 6px;font-size:12px;">
				<option value="1st">1st</option>
				<option value="2nd">2nd</option>
				<option value="Descanso">Descanso</option>
				<option value="Final">Final</option>
			</select>
			<input id="pipMinutes" type="number" min="0" style="width:44px;background:#1c222b;color:#fff;border:1px solid #3a4552;border-radius:4px;text-align:center;font-size:16px;font-weight:bold;" />
			<span style="font-size:16px;font-weight:bold;">:</span>
			<input id="pipSeconds" type="number" min="0" max="59" style="width:44px;background:#1c222b;color:#fff;border:1px solid #3a4552;border-radius:4px;text-align:center;font-size:16px;font-weight:bold;" />
		</div>
		<div style="display:flex;align-items:center;justify-content:center;">
			<button id="pipToggle" style="height:36px;padding:0 14px;border-radius:8px;background:#2d6ae0;color:#fff;font-weight:bold;">▶ Iniciar</button>
		</div>
	`;

	pipWindow.document.querySelectorAll('button').forEach((btn) => {
		btn.style.cursor = 'pointer';
		btn.style.border = 'none';
		btn.style.color = '#fff';
		btn.style.fontWeight = 'bold';
		if (!btn.style.background) btn.style.background = '#3a4552';
	});

	const pip = {
		homeLabel: pipWindow.document.getElementById('pipHomeLabel'),
		homeScore: pipWindow.document.getElementById('pipHomeScore'),
		homeMinus: pipWindow.document.getElementById('pipHomeMinus'),
		homePlus: pipWindow.document.getElementById('pipHomePlus'),
		awayLabel: pipWindow.document.getElementById('pipAwayLabel'),
		awayScore: pipWindow.document.getElementById('pipAwayScore'),
		awayMinus: pipWindow.document.getElementById('pipAwayMinus'),
		awayPlus: pipWindow.document.getElementById('pipAwayPlus'),
		period: pipWindow.document.getElementById('pipPeriod'),
		minutes: pipWindow.document.getElementById('pipMinutes'),
		seconds: pipWindow.document.getElementById('pipSeconds'),
		toggle: pipWindow.document.getElementById('pipToggle'),
	};

	// Reutilizamos los mismos controles del panel principal (mismos handlers,
	// mismos topes por periodo, mismo clamp de minutos/segundos) en vez de
	// duplicar la lógica: la ventanita solo refleja el valor ahí y dispara
	// el evento real sobre el control original.
	pip.homeMinus.addEventListener('click', () => els.homeMinus.click());
	pip.homePlus.addEventListener('click', () => els.homePlus.click());
	pip.awayMinus.addEventListener('click', () => els.awayMinus.click());
	pip.awayPlus.addEventListener('click', () => els.awayPlus.click());
	pip.toggle.addEventListener('click', () => els.timerToggle.click());

	pip.period.addEventListener('change', () => {
		els.periodSelect.value = pip.period.value;
		els.periodSelect.dispatchEvent(new Event('change'));
	});
	pip.minutes.addEventListener('change', () => {
		els.timerMinutes.value = pip.minutes.value;
		els.timerMinutes.dispatchEvent(new Event('change'));
	});
	pip.seconds.addEventListener('change', () => {
		els.timerSeconds.value = pip.seconds.value;
		els.timerSeconds.dispatchEvent(new Event('change'));
	});

	function syncPip() {
		if (!marcador.value) return;
		pip.homeLabel.textContent = marcador.value.home.name || 'Local';
		pip.awayLabel.textContent = marcador.value.away.name || 'Visitante';
		pip.homeScore.textContent = marcador.value.home.score;
		pip.awayScore.textContent = marcador.value.away.score;
		pip.period.value = marcador.value.period;
		pip.minutes.max = els.timerMinutes.max;
		if (pipWindow.document.activeElement !== pip.minutes) {
			pip.minutes.value = marcador.value.timer.minutes;
		}
		if (pipWindow.document.activeElement !== pip.seconds) {
			pip.seconds.value = pad(marcador.value.timer.seconds);
		}
		pip.toggle.textContent = marcador.value.timer.running ? '⏸ Pausar' : '▶ Iniciar';
		pip.toggle.style.background = marcador.value.timer.running ? '#b3382c' : '#2d6ae0';
	}

	marcador.on('change', syncPip);
	syncPip();

	pipCleanup = () => {
		marcador.removeListener('change', syncPip);
		pipWindow = null;
		pipCleanup = null;
	};
	pipWindow.addEventListener('pagehide', pipCleanup, { once: true });
}
