peripheral.find("modem", rednet.open)
local ServerId = 7

local webhookUrl = "[inputWebHookUrl]"

local payload = "hi Lol"

local headers = {
    ["Content-Type"] = "text/plain"
}



function SendString(payload)
    local response, err = http.post(webhookUrl, payload, headers)
    if response then
        print("Message sent! Code: " .. response.getResponseCode())
        response.close()
    else
        Connected = false
        response.close()
    end
end

function GetMap()
    local X,Y,Z = gps.locate()
    local CoordinateArray = {X,Y,Z}
    rednet.send(ServerId, CoordinateArray)
    local id, message = rednet.receive()
    return message
   
end

local Connected = false
while true do
    print("Trying to connect...")
    local response, err = http.get(webhookUrl)
    if response then
        Connected = true
        print("Connected!")
        while Connected do
            local response, err = http.get(webhookUrl)

            if not response then
                Connected = false
                print("Disconnecting")
                break
            end 

            local ResponseString =  response.readAll() 
            if ResponseString~= "hi lol" then
                local ResponseType = load(ResponseString)()
                print(ResponseType)
                if ResponseType == "map" then
                    local Map = GetMap()
                    SendString(textutils.serialiseJSON(Map))
                    
                end
            end
            sleep(1)
        end
    end
    sleep(5)
end