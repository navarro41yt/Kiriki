/**
 * Kiriki v2.0
 * @author Antonio Navarro
 */

(function() {
    'use strict';

    // ========== CONFIG ==========
    const VERSION = '2.0';
    const ROLL_COOLDOWN_MS = 800;

    // ========== DICE VALUES ==========
    const DICE_MAP = [
        { display: '...',  color: 'black', name: 'Puntitos Negros', value: 1 },
        { display: '....', color: 'red',   name: 'Puntitos Rojos',  value: 2 },
        { display: 'J',    color: 'black', name: 'Jota',            value: 3 },
        { display: 'Q',    color: 'black', name: 'Reina',           value: 4 },
        { display: 'K',    color: 'red',   name: 'Rey',             value: 5 },
        { display: '⬤',   color: 'red',   name: 'Huevo',           value: 6 }
    ];

    // ========== SPECIAL COMBOS ==========
    const DOUBLES = {
        0: ['Double Double Whiskey Black', 'Pareja de Puntitos Negros'],
        1: ['Double Double Whiskey Red', 'Pareja de Puntitos Rojos'],
        2: ['Pareja de Jotas', 'Jey Jey'],
        3: ['Pareja de Reinas', 'Pareja de Lesbianas', 'Pareja de Caballos'],
        4: ['Pareja de Reyes'],
        5: ['Pareja de Huevos', 'Pezones']
    };

    function getSpecialCombo(idx1, idx2) {
        var lo = Math.min(idx1, idx2);
        var hi = Math.max(idx1, idx2);

        if (lo === 0 && hi === 1) return '🔥 ¡¡KIRIKASO!! 🔥';
        if (lo === 4 && hi === 5) return '🧱 ¡¡LADRILLAZO!! 🧱';

        return null;
    }

    function pickRandom(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    // ========== STATE ==========
    var diceValues = [null, null];
    var diceCovered = [true, true];
    var isRolling = false;
    var soundEnabled = true;

    // ========== DOM ==========
    var dice1 = document.getElementById('dice1');
    var dice2 = document.getElementById('dice2');
    var dice1Value = dice1.querySelector('.dice__value');
    var dice2Value = dice2.querySelector('.dice__value');
    var diceEls = [dice1, dice2];
    var diceValueEls = [dice1Value, dice2Value];

    var dice1Label = document.getElementById('dice1Label');
    var dice2Label = document.getElementById('dice2Label');
    var diceLabels = [dice1Label, dice2Label];

    var rollBtn = document.getElementById('rollBtn');
    var coverBtn = document.getElementById('coverBtn');
    var coverIcon = document.getElementById('coverIcon');
    var coverLabel = document.getElementById('coverLabel');
    var coverHint = document.getElementById('coverHint');
    var gameStatus = document.getElementById('gameStatus');
    var resultDisplay = document.getElementById('resultDisplay');
    var resultContent = document.getElementById('resultContent');
    var resultTotal = document.getElementById('resultTotal');
    var soundToggle = document.getElementById('soundToggle');
    var soundOnIcon = document.getElementById('soundOnIcon');
    var soundOffIcon = document.getElementById('soundOffIcon');
    var helpBtn = document.getElementById('helpBtn');
    var helpModal = document.getElementById('helpModal');
    var closeHelp = document.getElementById('closeHelp');
    var versionBadge = document.getElementById('versionBadge');
    var particlesContainer = document.getElementById('particles');

    var rollAudio = document.getElementById('rollAudio');
    var coverAudio = document.getElementById('coverAudio');

    // ========== INIT ==========
    function init() {
        versionBadge.textContent = 'v' + VERSION;

        rollBtn.addEventListener('click', roll);
        coverBtn.addEventListener('click', toggleCoverAll);
        soundToggle.addEventListener('click', toggleSound);
        helpBtn.addEventListener('click', function() { helpModal.classList.add('visible'); });
        closeHelp.addEventListener('click', function() { helpModal.classList.remove('visible'); });
        helpModal.addEventListener('click', function(e) {
            if (e.target === helpModal) helpModal.classList.remove('visible');
        });

        dice1.addEventListener('click', function() { toggleSingleDice(0); });
        dice2.addEventListener('click', function() { toggleSingleDice(1); });

        document.addEventListener('keydown', function(e) {
            if (helpModal.classList.contains('visible')) {
                if (e.key === 'Escape') helpModal.classList.remove('visible');
                return;
            }
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                roll();
            }
            if (e.key === 'c' || e.key === 'C') {
                toggleCoverAll();
            }
            if (e.key === '1') {
                toggleSingleDice(0);
            }
            if (e.key === '2') {
                toggleSingleDice(1);
            }
        });

        setCoveredBoth(true);
        createParticles();

        console.log(
            '%c🎲 Kiriki v' + VERSION + ' %c by Antonio Navarro',
            'background: #6366F1; color: white; padding: 8px 12px; border-radius: 6px 0 0 6px; font-weight: bold; font-size: 14px;',
            'background: #1E293B; color: #94A3B8; padding: 8px 12px; border-radius: 0 6px 6px 0; font-size: 14px;'
        );
    }

    // ========== PARTICLES ==========
    function createParticles() {
        var colors = ['#6366F1', '#818CF8', '#F59E0B', '#10B981', '#EF4444'];
        
        for (var i = 0; i < 30; i++) {
            var particle = document.createElement('div');
            particle.className = 'particle';
            
            var size = Math.random() * 6 + 2;
            var left = Math.random() * 100;
            var duration = Math.random() * 15 + 10;
            var delay = Math.random() * 20;
            var color = colors[Math.floor(Math.random() * colors.length)];
            
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            particle.style.left = left + '%';
            particle.style.background = color;
            particle.style.animationDuration = duration + 's';
            particle.style.animationDelay = delay + 's';
            particle.style.boxShadow = '0 0 ' + (size * 2) + 'px ' + color;
            
            particlesContainer.appendChild(particle);
        }
    }

    // ========== DICE LABELS ==========
    function updateDiceLabel(index) {
        if (diceValues[index] === null || diceCovered[index]) {
            diceLabels[index].innerHTML = 'Dado ' + (index + 1) + ' <kbd>' + (index + 1) + '</kbd>';
            diceLabels[index].classList.remove('revealed');
            return;
        }

        var d = DICE_MAP[diceValues[index]];
        diceLabels[index].innerHTML = d.name + ' <span class="dice__label-value">(' + d.value + ')</span> <kbd>' + (index + 1) + '</kbd>';
        diceLabels[index].classList.add('revealed');
    }

    function updateBothLabels() {
        updateDiceLabel(0);
        updateDiceLabel(1);
    }

    // ========== ROLL ==========
    function roll() {
        if (isRolling) return;
        isRolling = true;

        rollBtn.disabled = true;
        playSound(rollAudio);
        setStatus('Tirando dados...', true);

        dice1.classList.add('rolling');
        dice2.classList.add('rolling');
        dice1.classList.remove('covered');
        dice2.classList.remove('covered');

        // Reset labels during roll
        diceLabels[0].innerHTML = 'Dado 1 <kbd>1</kbd>';
        diceLabels[1].innerHTML = 'Dado 2 <kbd>2</kbd>';
        diceLabels[0].classList.remove('revealed');
        diceLabels[1].classList.remove('revealed');

        var animInterval = setInterval(function() {
            var rand1 = DICE_MAP[Math.floor(Math.random() * 6)];
            var rand2 = DICE_MAP[Math.floor(Math.random() * 6)];
            dice1Value.textContent = rand1.display;
            dice1Value.className = 'dice__value ' + rand1.color;
            dice2Value.textContent = rand2.display;
            dice2Value.className = 'dice__value ' + rand2.color;
        }, 80);

        setTimeout(function() {
            clearInterval(animInterval);

            dice1.classList.remove('rolling');
            dice2.classList.remove('rolling');

            diceValues[0] = Math.floor(Math.random() * 6);
            diceValues[1] = Math.floor(Math.random() * 6);

            updateDiceDisplay();
            setCoveredBoth(false);

            showResult();
            setStatus('¡Dados lanzados!', false);

            setTimeout(function() {
                isRolling = false;
                rollBtn.disabled = false;
            }, ROLL_COOLDOWN_MS);

        }, 600);
    }

    // ========== COVER / UNCOVER ==========
    function toggleSingleDice(index) {
        if (diceValues[index] === null || isRolling) return;

        playSound(coverAudio);

        if (diceCovered[index]) {
            diceCovered[index] = false;
            diceEls[index].classList.remove('covered');
            var d = DICE_MAP[diceValues[index]];
            diceValueEls[index].textContent = d.display;
            diceValueEls[index].className = 'dice__value ' + d.color;

            diceEls[index].classList.add('peeking');
            setTimeout(function() {
                diceEls[index].classList.remove('peeking');
            }, 400);
        } else {
            diceCovered[index] = true;
            diceEls[index].classList.add('covered');
            diceValueEls[index].textContent = '?';
            diceValueEls[index].className = 'dice__value';
        }

        updateDiceLabel(index);
        updateCoverButtonState();
        updateResultVisibility();
    }

    function toggleCoverAll() {
        if (diceValues[0] === null || isRolling) return;

        playSound(coverAudio);

        var bothUncovered = !diceCovered[0] && !diceCovered[1];

        if (bothUncovered) {
            setCoveredBoth(true);
            setStatus('Dados tapados', false);
        } else {
            setCoveredBoth(false);
            updateDiceDisplay();
            setStatus('Dados destapados', false);
        }

        updateResultVisibility();
    }

    function setCoveredBoth(state) {
        diceCovered[0] = state;
        diceCovered[1] = state;

        for (var i = 0; i < 2; i++) {
            if (state) {
                diceEls[i].classList.add('covered');
                diceValueEls[i].textContent = '?';
                diceValueEls[i].className = 'dice__value';
            } else {
                diceEls[i].classList.remove('covered');
            }
        }

        updateBothLabels();
        updateCoverButtonState();
    }

    function updateCoverButtonState() {
        var bothUncovered = !diceCovered[0] && !diceCovered[1];
        var anyUncovered = !diceCovered[0] || !diceCovered[1];

        if (bothUncovered) {
            coverIcon.textContent = '🫣';
            coverLabel.textContent = 'Tapar Todo';
            coverHint.textContent = 'Oculta ambos dados';
        } else if (anyUncovered) {
            coverIcon.textContent = '👀';
            coverLabel.textContent = 'Destapar Todo';
            coverHint.textContent = 'Un dado está tapado';
        } else {
            coverIcon.textContent = '👀';
            coverLabel.textContent = 'Destapar Todo';
            coverHint.textContent = 'Muestra ambos dados';
        }
    }

    function updateResultVisibility() {
        var bothUncovered = !diceCovered[0] && !diceCovered[1];

        if (bothUncovered && diceValues[0] !== null) {
            showResult();
        } else {
            resultDisplay.style.display = 'none';
        }
    }

    // ========== DISPLAY ==========
    function updateDiceDisplay() {
        for (var i = 0; i < 2; i++) {
            if (!diceCovered[i] && diceValues[i] !== null) {
                var d = DICE_MAP[diceValues[i]];
                diceValueEls[i].textContent = d.display;
                diceValueEls[i].className = 'dice__value ' + d.color;
            }
        }
    }

    function showResult() {
        var d1 = DICE_MAP[diceValues[0]];
        var d2 = DICE_MAP[diceValues[1]];
        var total = d1.value + d2.value;

        var resultText = '';
        var isSpecial = false;

        // Check doubles first
        if (diceValues[0] === diceValues[1]) {
            var doubleName = pickRandom(DOUBLES[diceValues[0]]);
            resultText = '✨ ¡' + doubleName + '! ✨';
            isSpecial = true;
        } else {
            // Check special combos
            var special = getSpecialCombo(diceValues[0], diceValues[1]);
            if (special) {
                resultText = special;
                isSpecial = true;
            } else {
                // Normal: names
                resultText = d1.name + ' + ' + d2.name;
            }
        }

        resultContent.textContent = resultText;

        // Show total always, but style differently for specials
        resultTotal.textContent = 'Total: ' + total;
        resultTotal.className = 'game__result-total' + (isSpecial ? ' special' : '');

        resultDisplay.style.display = 'block';
    }

    // ========== STATUS ==========
    function setStatus(text, rolling) {
        var statusSpan = gameStatus.querySelector('span');
        statusSpan.textContent = text;

        if (rolling) {
            gameStatus.classList.add('rolling');
        } else {
            gameStatus.classList.remove('rolling');
        }
    }

    // ========== SOUND ==========
    function toggleSound() {
        soundEnabled = !soundEnabled;

        if (soundEnabled) {
            soundOnIcon.style.display = 'block';
            soundOffIcon.style.display = 'none';
        } else {
            soundOnIcon.style.display = 'none';
            soundOffIcon.style.display = 'block';
        }
    }

    function playSound(audio) {
        if (!soundEnabled) return;
        audio.currentTime = 0;
        audio.play().catch(function() {});
    }

    // ========== START ==========
    init();
})();
