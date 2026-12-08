/*
 * Slow auto-drift for the sideways galleries.
 *
 * The strip creeps to the right on its own, like a slideshow.
 * It pauses while the mouse is over the photos and the moment someone
 * scrolls, swipes, taps or uses the arrows or keys. It starts again after a few
 * quiet seconds. At the end it fades out, jumps back to the start and
 * fades in. It stays off for visitors who ask their device for less motion.
 *
 * ON/OFF SWITCH: set AUTO_DRIFT_ON to false to turn it off everywhere.
 */
(function(){
    var AUTO_DRIFT_ON = true;

    var SPEED = 20;            // pixels per second. Lower is slower.
    var START_DELAY = 4000;    // wait this long after the page loads
    var RESUME_AFTER = 8000;   // quiet time before it starts again after someone touches it
    var END_PAUSE = 3000;      // rest on the last photo before looping
    var FADE_MS = 800;         // fade out and in when looping back

    if(!AUTO_DRIFT_ON){ return; }

    var gallery = document.getElementById('gallery');
    if(!gallery){ return; }
    var wrapper = gallery.parentElement;

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    function reducedMotion(){ return !!(motionQuery && motionQuery.matches); }

    var pos = gallery.scrollLeft;   // exact position, kept with fractions
    var shown = Math.round(pos);    // whole pixel the strip is actually at
    var lastTime = null;
    var hovering = false;
    var looping = false;
    var wasPaused = true;
    var userPausedUntil = Date.now() + START_DELAY;
    var atEndSince = null;

    gallery.style.transition = 'opacity ' + FADE_MS + 'ms ease';

    // While drifting, turn off the page's smooth scrolling so each tiny step
    // lands at once. iPhone Safari restarts a smooth scroll on every step
    // otherwise and the strip never gets anywhere. Put it back when paused.
    function setDrifting(on){
        gallery.style.scrollBehavior = on ? 'auto' : '';
    }

    // Move in whole pixels only. iPhone Safari drops fractions of a pixel.
    function moveTo(x){
        pos = x;
        var whole = Math.round(x);
        if(whole !== shown){
            shown = whole;
            gallery.scrollLeft = whole;
        }
    }

    function userTouched(){
        userPausedUntil = Date.now() + RESUME_AFTER;
        atEndSince = null;
        setDrifting(false);
    }

    // Anything the visitor does pauses the drift
    ['wheel', 'touchstart', 'pointerdown'].forEach(function(type){
        wrapper.addEventListener(type, userTouched, { passive:true });
    });
    document.addEventListener('keydown', userTouched);

    // Desktop: stay still while the mouse is over the photos
    wrapper.addEventListener('pointerenter', function(e){
        if(e.pointerType === 'mouse'){ hovering = true; setDrifting(false); }
    });
    wrapper.addEventListener('pointerleave', function(e){
        if(e.pointerType === 'mouse'){ hovering = false; userTouched(); }
    });

    function loopToStart(){
        looping = true;
        gallery.style.opacity = '0';
        setTimeout(function(){
            setDrifting(true);
            moveTo(0);
            gallery.style.opacity = '1';
            setTimeout(function(){
                looping = false;
                atEndSince = null;
                userPausedUntil = Date.now() + 2000;
            }, FADE_MS);
        }, FADE_MS);
    }

    function tick(now){
        var dt = lastTime === null ? 0 : Math.min(now - lastTime, 100);
        lastTime = now;

        var paused = hovering || looping || reducedMotion() || Date.now() < userPausedUntil;

        if(paused){
            wasPaused = true;
        } else {
            if(wasPaused){
                // Pick up from wherever the visitor left the strip
                wasPaused = false;
                setDrifting(true);
                pos = gallery.scrollLeft;
                shown = Math.round(pos);
            }
            // Something else moved the strip a long way. Carry on from there.
            if(Math.abs(gallery.scrollLeft - shown) > 50){
                pos = gallery.scrollLeft;
                shown = Math.round(pos);
            }
            var maxScroll = gallery.scrollWidth - gallery.clientWidth;
            if(maxScroll > 0){
                if(pos >= maxScroll - 1){
                    if(atEndSince === null){ atEndSince = now; }
                    if(now - atEndSince >= END_PAUSE){ loopToStart(); }
                } else {
                    moveTo(Math.min(pos + SPEED * dt / 1000, maxScroll));
                }
            }
        }

        requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
})();
