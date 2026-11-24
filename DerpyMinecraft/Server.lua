peripheral.find("modem", rednet.open)
while true do
    local id,message = rednet.receive()
    local Diff = 2

    local X = message[1]
    local Y = message[1]
    local Z = message[1]


    local Nearby = commands.getBlockInfos(X-Diff,Y-Diff,Z,X+Diff,Y+Diff,Z)
    rednet.send(id,Nearby)

end