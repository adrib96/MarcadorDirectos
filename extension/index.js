module.exports = function (nodecg) {
	const DEFAULTS = {
		visible: true,
		quickMode: false,
		period: '1st',
		goalAnimation: 'bump',
		timer: { minutes: 0, seconds: 0, running: false },
		home: { name: 'LOCAL', color: '#c0392b', color2: '', logo: '', logoScale: 1, score: 0 },
		away: { name: 'VISITANTE', color: '#3fae44', color2: '', logo: '', logoScale: 1, score: 0 },
	};

	const marcador = nodecg.Replicant('marcador');

	// Si el replicant quedó con datos incompletos (por ejemplo, de una versión
	// anterior del bundle), le rellenamos las partes que falten sin pisar lo
	// que sí esté bien. Esto evita los errores "Cannot read properties of undefined".
	function ensureShape() {
		if (!marcador.value) {
			marcador.value = JSON.parse(JSON.stringify(DEFAULTS));
			return;
		}
		if (!marcador.value.home) marcador.value.home = { ...DEFAULTS.home };
		if (!marcador.value.away) marcador.value.away = { ...DEFAULTS.away };
		if (typeof marcador.value.home.color2 !== 'string') marcador.value.home.color2 = '';
		if (typeof marcador.value.away.color2 !== 'string') marcador.value.away.color2 = '';
		if (typeof marcador.value.home.logoScale !== 'number') marcador.value.home.logoScale = 1;
		if (typeof marcador.value.away.logoScale !== 'number') marcador.value.away.logoScale = 1;
		if (!marcador.value.timer) marcador.value.timer = { ...DEFAULTS.timer };
		if (typeof marcador.value.period !== 'string') marcador.value.period = DEFAULTS.period;
		if (typeof marcador.value.goalAnimation !== 'string') marcador.value.goalAnimation = DEFAULTS.goalAnimation;
		if (typeof marcador.value.visible !== 'boolean') marcador.value.visible = DEFAULTS.visible;
		if (typeof marcador.value.quickMode !== 'boolean') marcador.value.quickMode = DEFAULTS.quickMode;
	}

	ensureShape();
	marcador.on('change', ensureShape);

	// El cronómetro corre en el servidor para que esté siempre sincronizado
	// entre el panel de control y el graphic, incluso si recargás alguno de los dos.
	// Cuenta hacia arriba de forma continua: 00:00→30:00 en el primer periodo
	// y sigue 30:00→60:00 en el segundo. El tope depende del periodo actual,
	// así el reloj nunca puede pasarse de los 30:00 durante el 1er tiempo.
	// El avance automático de periodo (1st→2nd al llegar al tope, o desde el
	// descanso) lo maneja el panel de control al presionar "Iniciar".
	setInterval(() => {
		if (!marcador.value || !marcador.value.timer || !marcador.value.timer.running) {
			return;
		}

		const cap = marcador.value.period === '2nd' ? 60 : 30;
		let { minutes, seconds } = marcador.value.timer;

		if (minutes >= cap) {
			marcador.value.timer.running = false;
			return;
		}

		if (seconds >= 59) {
			minutes += 1;
			seconds = 0;
		} else {
			seconds += 1;
		}

		if (minutes >= cap) {
			minutes = cap;
			seconds = 0;
			marcador.value.timer.running = false;
		}

		marcador.value.timer.minutes = minutes;
		marcador.value.timer.seconds = seconds;
	}, 1000);

	nodecg.log.info('Extension del marcador de balonmano cargada.');
};
