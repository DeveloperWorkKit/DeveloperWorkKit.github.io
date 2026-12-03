'use strict';
self.onmessage = ({data: {pattern, flags, text}}) => {
    try {
        const regex = new RegExp(pattern, flags);
        const matches = [];
        let match;
        while ((match = regex.exec(text)) !== null) {
            if (!match[0].length) {
                if (match.index >= text.length) break;
                regex.lastIndex = match.index + 1;
                continue;
            }
            if (matches.length >= 20000) throw new Error('매칭 20,000건 초과: 입력 또는 패턴을 나누어 처리해 주세요.');
            matches.push({start: match.index, end: match.index + match[0].length, raw: match[0]});
            if (!regex.global) break;
        }
        self.postMessage({matches});
    } catch (error) { self.postMessage({error: error.message}); }
};
