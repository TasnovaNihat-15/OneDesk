import { env } from './config/env.js';
import app from './app.js';
import { restoreDemoImages } from './services/demoImages.js';

// Missing demo photos must never stop the API from starting.
await restoreDemoImages().catch((err) => console.warn(`Could not restore demo images: ${err.message}`));

app.listen(env.port, (err) => {
    if (err) {
        console.error(`Could not start on port ${env.port}: ${err.message}`);
        process.exit(1);
    }
    console.log(`API running on port ${env.port}`);
});