const { Client, Events, GatewayIntentBits, shouldUseGlobalFetchAndWebSocket, VoiceRegion, getInitialSendRateLimitState, NewsChannel } = require('discord.js');
let fs = require('fs');
const express = require('express');
const app = express();
const PORT = process.env.PORT || 61722;
const { token } = require('./config.json');
const { findPackageJSON } = require('module');
const { totalmem } = require('os');
let EmojiLookup
const client = new Client({ intents: [GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.MessageContent,
		GatewayIntentBits.GuildMembers,] });

client.once(Events.ClientReady, async (readyClient) => {
	console.log(`Ready! Logged in as ${readyClient.user.tag}`);
    const emojis = await readyClient.application.emojis.fetch();

    EmojiLookup = Object.fromEntries(
        emojis.map(emoji => [emoji.name, emoji.id])
    );
});
client.login(token);


let Heartbeat = []
let Attention = {"OnMessage":[]}
let Cycle = 0

//Memory
let MemoryTemplate = {
    "Bank": {"555":0},
    "Admins" : ["555","569611563745542174"],
    "Responses" : ["hi lol"]
}


const TIMEOUT = 5000;



function waitForMinecraftReturn() {
    return new Promise((resolve, reject) => {
        const interval = setInterval(() => {
            if (MinecraftReturn !== "") {
                clearInterval(interval);
                clearTimeout(timer);
                resolve(true);
            }
        }, 50);
        const timer = setTimeout(() => {
            clearInterval(interval);
            resolve(false);
        }, TIMEOUT);
    });
}



//////////////////////////
//  Minecraft Logic     //
//////////////////////////



let ToSendToMinecraft = "hi lol"
let MinecraftReturn = ""

app.get('/', (req, res) => {
    res.send(ToSendToMinecraft);
    ToSendToMinecraft = "hi lol"
});

app.post('/',express.text({ type: 'text/plain' }), (req, res) => {

  MinecraftReturn = req.body
  res.send('Got It <3');
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});


function MinecraftBlockToEmoji(MinecraftId){
    let Name = MinecraftId.split(":")[1]
    let EmojiId = EmojiLookup[Name]
    if (Name == "turtle_advanced"){
        return "<a:turtle_advanced2:1501254412570460360>"
    }
    
    let NewString = "<:".concat(Name).concat(":").concat(EmojiId).concat(">")

    
    return NewString
}


function ParseMap(AreaData){
    let ReplyString = ""
    AreaData = AreaData.reverse()
    let Width = 5
    let Total = 0
    AreaData.forEach(Block => {
        Total += 1
        ReplyString = ReplyString.concat(MinecraftBlockToEmoji(Block.name)).concat()

        if (Total == Width){
            ReplyString = ReplyString.concat("\n")
            Total = 0
        }

    });
    return ReplyString
}


async function MinecraftSendMap(message){
    let result = await waitForMinecraftReturn();
    if (result == false){
        message.reply("Minecraft Server Offline Or Busy")
        MinecraftReturn = ""
        ToSendToMinecraft = "hi lol"
    }else{
        let ParsedReturn = JSON.parse(MinecraftReturn)
        MinecraftReturn = ""
        message.reply(ParseMap(ParsedReturn))
    }
}



//////////////////////////
//  Making Thoughts     //
//////////////////////////


//Basic Checkers//
function IsMessage(message,Checking){
    if (message.content == Checking){
        return true
    }
    return false
}

function Contains(message,Checking){
    return message.content.includes(Checking) 
}

function StartsWith(message,Checking){
    let CheckingLength = Checking.length
    let NewContent = message.content.slice(0,CheckingLength)
    if (NewContent.toLowerCase()== Checking.toLowerCase()){
        return true
    }
    return false
    
}

function HasEnoughMoney(message,Amount){
    let id = message.author.id
    initBank(id)
    return BankBalance(id) >= Amount
}

function IsAdmin(message){
    return Memory.Admins.includes(message.author.id)
}

//Basic Responses//
function SendMessage(message,ToSend){
    message.reply(ToSend)
    return true
}

function GiveMoney(message,Amount){
    let id = message.author.id
    let Bank = Memory.Bank
    initBank(id)
    let BaseAmount = Bank[id]
    Bank[id] = BaseAmount + Amount
}


//Utility//

function BankBalance(id){
    return Memory.Bank[id]
}


function PayUser(Donerid,Recipientid,Amount){
    GiveMoney(Donerid,-Amount)
    GiveMoney(Recipientid,Amount)
}

function GetRandomResponse(){
    return Memory.Responses[Math.floor(Math.random() * Memory.Responses.length)];
}

//////////////
//  Misc    //
//////////////


//Recall Memory
function Recall(){
    let LongTerm = fs.readFileSync('memory.json', 'utf8')
    Memory = JSON.parse(LongTerm)
    let Responses = fs.readFileSync('Responses.json', 'utf8')
    Memory.Responses = JSON.parse(Responses)
}

//Store Memory
function Store(){
    let Thoughts = JSON.stringify(Memory)
    fs.writeFileSync("memory.json", Thoughts);

}

//Initialise Bank
function initBank(id){

    if (Memory.Bank[id] == undefined){
        Memory.Bank[id] = 0
    }
}

//Initialise Memory
function initMemory(){
    Memory = MemoryTemplate
}

//Add Attention
function PayAttention(Listener){
    Attention.OnMessage.push(Listener)
}

//Add Heartbeat
function StartTask(Task){
    Heartbeat.push(Task)
}

//Run Functions Recursively
//INPUT : message, Statement
function RecursiveFunction(message, Statement) {
    let NewArgs = []
    if (typeof Statement.Arguments != "object"){
        NewArgs.push(Statement.Arguments)
    }
    Statement.Arguments.forEach(Argument => {

        if(Argument == undefined){
            NewArgs.push(message)
            
        }else if(typeof Argument != "object"){
            NewArgs.push(Argument)
            
        }else{
             NewArgs.push(RecursiveFunction(message,Argument))
        }
       
    });


    if (NewArgs.length == 0){
        return Statement.Function.apply(null)
    }
    return Statement.Function.apply(null,NewArgs)
}

//////////////////////////
//  Setting Routines    //
//////////////////////////


//Setting Memory Upon Awake
Recall()

//On Message Attention Seeker
client.on('messageCreate', async message => {
    if (message.author.id == client.user.id){
        return
    }
    let i = Attention.OnMessage.length 
    while (i--){
        let Seeker = Attention.OnMessage[i]
        let Results = true
        Seeker.Checkers.forEach(element => {
            let Result = element
            if (typeof element == "object"){
                Result = RecursiveFunction(message,element) 
            }
            if(Result == false){
                Results = false
            }
        });
        if (Results == false){
            continue
        }

        Seeker.Responses.forEach(element => {
            let Result = element
            if (typeof element == "object"){
                Result = RecursiveFunction(message,element) 
            }
            if(Result == false){
                Results = false
            }
        });
        if (Results == false){
            Attention.OnMessage.splice(i,1)
        }


    };
})

//Heartbeat
setInterval(() => {
    let i = Heartbeat.length
    while (i--){
            let Task = Heartbeat[i]
            if (Cycle % Task[0] == 0){
                let Response = Task[1]()
                if (Response == false){
                    Heartbeat.splice(i,1)
                }
            }
    }
    Cycle++
}, 100);


//////////////////////////
//  Setting Processes   //
//////////////////////////

//Templates

let ExampleSeeker = {
    "Checkers": [],
    "Responses":[]
}

let ExampleChecker = {
    "Function": StartsWith,
    "Arguments": []
}

let ExampleResponse = {
    "Function": console.log,
    "Arguments": []
} 

let MirrorMessage = {
    "Function":SendMessage,
    "Arguments": [undefined,{
        "Function": (b)=>{return b},
        "Arguments": [undefined]
    }]
}

let AdminCheck = {
    "Function": IsAdmin,
    "Arguments": [undefined]
}

let RandomResonse =  {
    "Function":GetRandomResponse,
    "Arguments":[]
}
let SendRandomResponse = {
        "Function":SendMessage,
        "Arguments":[undefined,RandomResonse]
    }


PayAttention({
    "Checkers": [{
        "Function":IsMessage,
        "Arguments": [undefined,"take"]
    },AdminCheck],
    "Responses":[MirrorMessage,{
        "Function":GiveMoney,
        "Arguments":[undefined,-500]
    }]
})

//SimpleResponse
PayAttention({
    "Checkers": [{
        "Function":IsMessage,
        "Arguments": [undefined,"?"]
    },AdminCheck],
    "Responses":[SendRandomResponse]
})
//PingResponse
PayAttention({
    "Checkers": [{
        "Function":Contains,
        "Arguments": [undefined,"<@1465411330122190891>"]
    },AdminCheck],
    "Responses":[SendRandomResponse]
})


// Minecraft Attentions

PayAttention({
    "Checkers": [{
        "Function":IsMessage,
        "Arguments": [undefined,"%view"]
    },AdminCheck],
    "Responses":[
        {
            "Function": async(message) => {
                ToSendToMinecraft = "return 'map'"
                MinecraftSendMap(message)
            },
            "Arguments": [undefined]
        }
    ]
})

PayAttention({
    "Checkers": [{
        "Function":Contains,
        "Arguments": [undefined,"%left"]
    },AdminCheck],
    "Responses":[
        {
            "Function": async(message) => {
                ToSendToMinecraft = "turtle.turnRight(); turtle.dig(); turtle.forward();turtle.turnLeft();return 'map'"
                MinecraftSendMap(message)
            },
            "Arguments": [undefined]
        }
    ]
})

PayAttention({
    "Checkers": [{
        "Function":Contains,
        "Arguments": [undefined,"%right"]
    },AdminCheck],
    "Responses":[
        {
            "Function": async(message) => {
                ToSendToMinecraft = "turtle.turnLeft(); turtle.dig(); turtle.forward();turtle.turnRight();return 'map'"
                MinecraftSendMap(message)
            },
            "Arguments": [undefined]
        }
    ]
})

PayAttention({
    "Checkers": [{
        "Function":Contains,
        "Arguments": [undefined,"%up"]
    },AdminCheck],
    "Responses":[
        {
            "Function": async(message) => {
                ToSendToMinecraft = "turtle.digUp(); turtle.up();return 'map'"
                MinecraftSendMap(message)
            },
            "Arguments": [undefined]
        }
    ]
})

PayAttention({
    "Checkers": [{
        "Function":Contains,
        "Arguments": [undefined,"%down"]
    },AdminCheck],
    "Responses":[
        {
            "Function": async(message) => {
                 ToSendToMinecraft = "turtle.digDown(); turtle.down();return 'map'"
                MinecraftSendMap(message)
            },
            "Arguments": [undefined]
        }
    ]
})


//Adding Memory To Heartbeat
StartTask([200,Store])
StartTask([5,() => {console.log()}])


