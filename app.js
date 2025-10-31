document.addEventListener('DOMContentLoaded', function() {
    const chatMessages = document.getElementById('chat-messages');
    const userInput = document.getElementById('user-input');
    const sendButton = document.getElementById('send-button');

    sendButton.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    function sendMessage() {
        const message = userInput.value.trim();
        if (message) {
            addMessage(message, 'user-message');
            userInput.value = '';
            
            // 调用n8n工作流
            callN8NWorkflow(message);
        }
    }

    function addMessage(text, className) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', className);
        messageElement.textContent = text;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // 欢迎消息内容
const welcomeMessage = `您好！作为您的智能助手，我将根据您的具体问题、历史对话记录（如果有）和知识库中的相关信息，为您提供准确且有用的回答。

请告诉我您的问题或需求，我会尽力帮助您！例如：
- 需要解释某个概念或提供知识？
- 需要解决技术或生活问题？
- 需要分析数据或生成内容？
- 其他任何我能协助的事情。`;

function callN8NWorkflow(userQuestion) {
    // 如果是首次加载，显示欢迎消息
    if (!window.welcomeShown) {
        window.welcomeShown = true;
        const welcomeElement = document.createElement('div');
        welcomeElement.classList.add('message', 'bot-message');
        chatMessages.appendChild(welcomeElement);
        
        // 流式显示欢迎消息
        let i = 0;
        const welcomeInterval = setInterval(() => {
            if (i < welcomeMessage.length) {
                welcomeElement.textContent = welcomeMessage.substring(0, i+1);
                chatMessages.scrollTop = chatMessages.scrollHeight;
                i++;
            } else {
                clearInterval(welcomeInterval);
            }
        }, 30);
        return;
    }

    // 创建消息容器用于流式输出
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', 'bot-message');
    chatMessages.appendChild(messageElement);
    
    // 显示"正在输入..."状态
    let dots = 0;
    const typingInterval = setInterval(() => {
        dots = (dots + 1) % 4;
        messageElement.textContent = '正在输入' + '.'.repeat(dots);
    }, 500);

    fetch('https://yangshengqianghebtu.app.n8n.cloud/webhook-test/task-assignment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                project_id: "proj_001",
                user_id: "user_123",
                team_id: "team_alpha",
                userRequirement: userQuestion
            })
        })
        .then(response => {
            clearInterval(typingInterval);
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let receivedText = '';

            function readChunk() {
                return reader.read().then(({done, value}) => {
                    if (done) {
                        return;
                    }

                    const chunk = decoder.decode(value, {stream: true});
                    receivedText += chunk;
                    
                    try {
                        // 处理可能的多JSON对象字符串
                        let contentText = '';
                        const jsonObjects = receivedText.split('\n');
                        
                        for (const jsonStr of jsonObjects) {
                            try {
                                const jsonData = JSON.parse(jsonStr);
                                console.log(jsonData);
                                if (jsonData.content) {
                                    contentText += jsonData.content;
                                }
                            } catch (e) {
                                // 忽略解析失败的片段
                            }
                        }
                        
                        if (contentText) {
                            messageElement.textContent = contentText;
                        } else {
                            messageElement.textContent = receivedText;
                        }
                    } catch (e) {
                        // 如果整体解析失败，直接显示原始内容
                        messageElement.textContent = receivedText;
                    }
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                    
                    return readChunk();
                });
            }
            
            return readChunk();
        })
        .catch(error => {
            clearInterval(typingInterval);
            messageElement.textContent = '抱歉，处理您的请求时出错，请稍后再试。';
            console.error('Error:', error);
        });
    }
});