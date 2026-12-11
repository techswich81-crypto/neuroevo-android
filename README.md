# 🧬 NeuroEvo – Pure JS Android-ready AI Trainer

**Koi Termux / Python nahi.**  
Sirf HTML + CSS + JavaScript.  
Apna HTML game daalo → AI uspe train ho jata hai.

## Kaise chalaye (PC / Mobile Browser)

1. Folder ko kisi bhi static server se serve karo, ya seedha `index.html` open karo (kuch browsers file:// pe iframe block karte hain).
2. Game select karo → **Start Training** dabao.
3. **Watch Best** se best agent dekh sakte ho.

## Apna Game kaise add karein

`games/yourgame/index.html` banao aur yeh API implement karo:

```js
window.GameAPI = {
  seed(n) {},                    // optional
  reset() {},
  step(action) { return {observation, reward, done, info} },
  getObservation() { return [/* numbers */]; },
  getFitness() { return number; },
  isDone() { return boolean; },
  render() {},                   // optional
  getActionSpace() { return {type:'discrete', n:2}; }
};
```

Phir `index.html` ke dropdown mein option add kar do.

## Android APK kaise banaye (bina coding ke)

### Sabse aasan tarike:

1. **PWA Builder** (https://www.pwabuilder.com)
   - Is folder ko GitHub pe push karo
   - PWA Builder pe URL do → Android package download

2. **Capacitor** (agar Android Studio hai)
   ```bash
   npm init @capacitor/app
   # files copy karo
   npx cap add android
   npx cap open android
   ```

3. Online APK makers (HTML to APK):
   - https://www.webintoapp.com
   - https://appsgeyser.com
   Bas is pure HTML/JS folder ko upload karke APK bana lo.

## Features
- Pure client-side neuroevolution (GA + Neural Net)
- Pluggable HTML games
- Live generation chart
- Watch best agent
- Mobile friendly UI
