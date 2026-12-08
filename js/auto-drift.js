/*
 * Slow auto-drift for the sideways galleries.
 *
 * The strip creeps to the right on its own, like a slideshow.
 * It pauses while the mouse is over the photos and the moment someone
 * scrolls, swipes, taps or uses the arrows. It starts again after a few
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
    var lastTime = null;
    var hovering = false;
    var looping = false;
    var userPausedUntil = Date.now() + START_DELAY;
    var atEndSince = null;

    gallery.style.transition = 'opacity ' + FADE_MS + 'ms ease';

    function moveTo(x){
        pos = x;
        // Jump without the page's smooth scrolling. Works in every browser,
        // including older iPhone Safari that doesn't know behavior 'instant'.
        gallery.style.scrollBehavior = 'auto';
        gallery.scrollLeft = x;
        gallery.style.scrollBehavior = '';
    }

    function userTouched(){
        userPausedUntil = Date.now() + RESUME_AFTER;
        atEndSince = null;
    }

    // Anything the visitor does pauses the drift
    ['wheel', 'touchstart', 'pointerdown'].forEach(function(type){
        wrapper.addEventListener(type, userTouched, { passive:true });
    });
    document.addEventListener('keydown', userTouched);

    // Desktop: stay still while the mouse is over the photos
    wrapper.addEventListener('pointerenter', function(e){
        if(e.pointerType === 'mouse'){ hovering = true; }
    });
    wrapper.addEventListener('pointerleave', function(e){
        if(e.pointerType === 'mouse'){ hovering = false; userTouched(); }
    });

    // Scrolling we did not cause (scrollbar, arrows, momentum) also pauses it
    gallery.addEventListener('scroll', function(){
        if(looping){ return; }
        if(Math.abs(gallery.scrollLeft - pos) > 3){
            pos = gallery.scrollLeft;
            userTouched();
        }
    }, { passive:true });

    function loopToStart(){
        looping = true;
        gallery.style.opacity = '0';
        setTimeout(function(){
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

        if(!paused){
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
