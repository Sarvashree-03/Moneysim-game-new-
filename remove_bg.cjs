const Jimp = require('jimp');
const path = require('path');

async function removeWhiteBg(filename) {
    console.log(`Processing ${filename}...`);
    const imagePath = path.join(__dirname, 'public', filename);
    const image = await Jimp.read(imagePath);
    
    // Using a simple flood fill or threshold
    // Let's iterate over pixels and make near-white transparent
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
        const red = this.bitmap.data[idx + 0];
        const green = this.bitmap.data[idx + 1];
        const blue = this.bitmap.data[idx + 2];
        const alpha = this.bitmap.data[idx + 3];

        // If it's white or very close to white (allow some threshold for compression artifacts)
        if (red > 230 && green > 230 && blue > 230) {
            this.bitmap.data[idx + 3] = 0; // set alpha to 0
        }
    });
    
    await image.writeAsync(imagePath);
    console.log(`Saved ${filename}`);
}

async function run() {
    try {
        await removeWhiteBg('character.png');
        await removeWhiteBg('companion.png');
        console.log('Backgrounds removed successfully!');
    } catch (err) {
        console.error('Error removing backgrounds:', err);
    }
}

run();
