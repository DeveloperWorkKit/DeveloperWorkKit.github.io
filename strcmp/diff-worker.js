'use strict';
importScripts('https://cdnjs.cloudflare.com/ajax/libs/diff_match_patch/20121119/diff_match_patch.js');
self.onmessage = ({data: {left, right}}) => {
    try {
        const engine = new diff_match_patch();
        engine.Diff_Timeout = 2;
        const diffs = engine.diff_main(left, right);
        engine.diff_cleanupSemantic(diffs);
        engine.diff_cleanupEfficiency(diffs);
        self.postMessage({diffs});
    } catch (err) { self.postMessage({error: err.message}); }
};
