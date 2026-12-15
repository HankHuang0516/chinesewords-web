/** 幼稚園ㄅㄆㄇ：這個分支是從國小認字寫字分出來的姊妹作，骨架相同。 */
export const APP_NAME = '幼稚園ㄅㄆㄇ';
/** 用黏土風關卡版面的課：認字 App 第 1 課，以及所有注音關卡。 */
export const isClayLesson = (id: string): boolean => id === 'k1-01' || id.startsWith('bpmf');
