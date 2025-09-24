// src/main.js
import * as a from './model';
import * as b from './service';
import * as c from './repository';
import * as d from './component';

// Make them globally available
window.BCS = {
  ...a,
  ...b,
  ...c,
  ...d,
};
