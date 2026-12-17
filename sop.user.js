(() => {
    'use strict';

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const norm = s => (s || '').replace(/\s+/g, '').trim();

    // 查找指定题号的题目容器
    function getQuestion(num) {
        const candidates = [...document.querySelectorAll(
            'div,li,fieldset,section'
        )].filter(el => {
            const t = norm(el.innerText);
            return new RegExp('^' + num + '[.．、]').test(t)
                && t.length < 3000;
        });

        return candidates.sort(
            (a, b) => a.innerText.length - b.innerText.length
        )[0] || null;
    }

    // 点击题目中的指定选项
    function choose(num, answer) {
        const block = getQuestion(num);
        if (!block) {
            console.warn(`题目${num}未找到`);
            return false;
        }

        const target = norm(answer);

        // 优先使用原生单选框
        const radios = [...block.querySelectorAll(
            'input[type="radio"]'
        )];

        for (const radio of radios) {
            const id = radio.id;
            const label = id
                ? document.querySelector(`label[for="${CSS.escape(id)}"]`)
                : null;

            const text = norm(
                label?.innerText ||
                radio.parentElement?.innerText
            );

            if (text === target) {
                if (!radio.checked) {
                    (label || radio).click();
                    radio.dispatchEvent(new Event('change', {
                        bubbles: true
                    }));
                }
                return true;
            }
        }

        // 兼容问卷星自定义选项
        const nodes = [...block.querySelectorAll(
            'label,.ui-radio,.jqradio,[role="radio"]'
        )];

        const item = nodes.find(el => norm(el.innerText) === target);

        if (item) {
            item.click();
            return true;
        }

        console.warn(`题目${num}未找到选项：${answer}`);
        return false;
    }

    // 设置输入框
    function fillQuestion(num, value) {
        const block = getQuestion(num);
        if (!block) return false;

        const input = block.querySelector(
            'input:not([type="radio"]):not([type="checkbox"]),textarea'
        );

        if (!input) {
            console.warn(`题目${num}未找到输入框`);
            return false;
        }

        setValue(input, value);
        return true;
    }

    function setValue(input, value) {
        const setter = Object.getOwnPropertyDescriptor(
            Object.getPrototypeOf(input), 'value'
        )?.set;

        if (setter) setter.call(input, value);
        else input.value = value;

        input.dispatchEvent(new Event('input', {
            bubbles: true
        }));
        input.dispatchEvent(new Event('change', {
            bubbles: true
        }));
    }

    // 根据字段附近文字寻找控件
    function findField(labelText, selector) {
        const elements = [...document.querySelectorAll(
            'label,span,div,p'
        )].filter(el =>
            norm(el.innerText) === norm(labelText)
        );

        for (const el of elements) {
            let parent = el;

            for (let i = 0; i < 6 && parent; i++) {
                const control = parent.querySelector(selector);
                if (control) return control;
                parent = parent.parentElement;
            }
        }

        return null;
    }

    // 设置下拉框
    function setSelect(label, value) {
        const select = findField(label, 'select');

        if (select) {
            const option = [...select.options].find(
                o => norm(o.textContent) === norm(value)
            );

            if (option) {
                select.value = option.value;
                select.dispatchEvent(new Event('change', {
                    bubbles: true
                }));
                return true;
            }
        }

        // 自定义下拉框暂不强制选择
        console.warn(`下拉框未能自动设置：${label}=${value}`);
        return false;
    }

    async function run() {
        const log = [];

        // 基本信息
        log.push(['部门', setSelect('部门：', '二中队')]);
        log.push(['职级', setSelect('职级/技术等级：', '副驾驶')]);

        const flight = findField('航班号：', 'input');

        if (flight) {
            setValue(flight, 'MU');
            log.push(['航班号', true]);
        } else {
            log.push(['航班号', false]);
        }

        await sleep(300);

        // 指定选择符合
        const compliant = [1, 3, 5, 11, 33, 36, 75, 113];

        for (const n of compliant) {
            log.push([`第${n}题`, choose(n, '符合')]);
            await sleep(80);
        }

        // 指定不适用
        for (const n of [82, 94, 108]) {
            log.push([`第${n}题`, choose(n, '不适用')]);
            await sleep(80);
        }

        // 进近数据
        log.push(['第95题', choose(95, '6-8NM')]);
        log.push(['第96题', fillQuestion(96, '7')]);
        log.push(['第97题', choose(97, '1000-2000ft')]);

        // 53、58、78题保留人工核实
        log.push(['第53、58、78题', '待人工核实']);

        console.table(log);

        alert(
            '自动填写操作已完成！\n\n' +
            '请检查基本信息、所有指定题目及填写结果。\n' +
            '第53、58、78题请根据实际观察填写。\n\n' +
            '本脚本不会自动提交问卷。'
        );
    }

    // 创建操作按钮
    const panel = document.createElement('div');

    panel.style.cssText = `
        position:fixed;
        right:20px;
        bottom:25px;
        z-index:999999;
        background:#1769aa;
        color:white;
        padding:14px 18px;
        border-radius:10px;
        box-shadow:0 3px 12px #0004;
        font-size:14px;
        cursor:pointer;
    `;

    panel.textContent = '开始自动填写';

    panel.onclick = async () => {
        panel.textContent = '正在填写...';
        panel.style.pointerEvents = 'none';

        try {
            await run();
            panel.textContent = '填写完成';
        } catch (e) {
            console.error(e);
            panel.textContent = '执行出错，请检查控制台';
        }

        panel.style.pointerEvents = 'auto';
    };

    document.body.appendChild(panel);

})();