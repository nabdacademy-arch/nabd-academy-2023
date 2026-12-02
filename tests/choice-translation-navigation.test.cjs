const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('a late translation cannot unlock the next question while its own lookup is pending', async () => {
  const nodes = new Map();
  function element() {
    return {style:{}, classList:{toggle(){}}, append(){}, replaceChildren(){},
      setAttribute(key,value){this[key]=value;}, addEventListener(key,fn){this[key]=fn;}};
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const responses = [];
  const query = {select(){return this;}, eq(){return this;}, maybeSingle(){
    return new Promise(resolve => responses.push(resolve));
  }};
  const context = vm.createContext({
    document:{getElementById:get, createElement:element, querySelector:()=>null},
    window:{OpenDoorsChoiceBank:{SOURCES:{biology:{},chemistry:{},medicine:{}}}},
    sdk:{createClient:()=>({from:()=>query})}
  });
  const source = fs.readFileSync(require.resolve('../assets/js/open-doors-choice.js'), 'utf8');
  vm.runInContext(source.replace(/import\("https:[^"]+"\)/, 'Promise.resolve(sdk)'), context);
  vm.runInContext(`
    sessions.single.questions = ['first','second'].map(id => ({
      q:{id, dbId:id, subject:'biology', options:['A','B']}, order:[0,1]
    }));
    showExam(sessions.single);
  `, context);
  const button = get('choiceSingleTranslate');
  const first = button.click();
  get('choiceSingleNext').click();
  const second = button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(responses.length, 2);
  responses[0]({error:{message:'offline'}});
  await first;
  assert.equal(button.disabled, true);
  await button.click();
  assert.equal(responses.length, 2);
  responses[1]({data:{question_ar:'السؤال الثاني', options_ar:['أ','ب']}});
  await second;
  assert.equal(button.disabled, false);
  assert.equal(get('choiceSinglePromptArabic').textContent, 'السؤال الثاني');
});
