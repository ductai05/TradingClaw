import { JSDOM } from 'jsdom';
const dom = new JSDOM();
console.log('JSDOM document created successfully:', dom.window.document.nodeName);
