import Sound from "react-native-sound"

Sound.setCategory('Playback');

// map các sound
const sounds: Record<string, Sound> = {};
let loopingKeys = new Set<string>();

const loadSound = (key: string, file: string) => {
    if (sounds[key]) return;

    sounds[key] = new Sound(file, Sound.MAIN_BUNDLE, (error) => {
        if (error) {
            console.log(`❌ Load sound ${file} failed`, error);
        }
    });
};

// Preload khi app start
export const initSounds = () => {
    loadSound('order', 'ding.mp3'); // đơn mới
    loadSound('order_completed', 'ting.mp3'); // đơn đã hoàn thành
};

// Play sound
export const playSound = (key: string) => {
    const sound = sounds[key];
    if (!sound) return;

    sound.stop(() => {
        sound.play((success) => {
            if (!success) {
                console.log(`❌ Play sound ${key} failed`);
            }
        });
    });
};


// dùng để test

export const playLoopSound  = (key: string) => {
    const sound = sounds[key];
    if (!sound) return;

    loopingKeys.add(key);
    sound.setNumberOfLoops(-1); // loop vô hạn
    sound.play();
};

export const stopSound = (key: string) => {
    const sound = sounds[key];
    if (!sound) return;

    loopingKeys.delete(key);
    sound.stop();
};