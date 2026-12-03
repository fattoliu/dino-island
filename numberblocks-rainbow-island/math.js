export const valid = n => Number.isInteger(n) && n >= 1 && n <= 10;
export function combine(a,b){if(!valid(a)||!valid(b)||a+b>10)return null;return a+b;}
export function split(n){if(!valid(n)||n<2)return null;return [Math.floor(n/2),Math.ceil(n/2)];}
export const colors=['','#eb2826','#ff8d26','#ffd521','#69bf23','#39c5ee','#5431c5','#a765c1','#f87cb5','#aeb2bb','#fff9ed'];
