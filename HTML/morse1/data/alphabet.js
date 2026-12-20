'use strict';

const CODE = Object.fromEntries(
  (
    'A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- ' +
    'W.-- X-..- Y-.-- Z--.. 0----- 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. ' +
    '?..--.. !-.-.-- ,--..-- /-..-. @.--.-. =-...- \'.----. "..-..-. :---... +.-.-.'
  )
    .split(' ')
    .map((s) => [s[0], s.slice(1)]),
);
// The full stop and the hyphen are written with the marks themselves, so they get their own lines.
CODE['.'] = '.-.-.-';
CODE['-'] = '-....-';
