// Each row describes one example, not a mandated call order.
export const flows =
  `Ignition and startup|Key on|Reset cause|EcuM:coordinate startup>Mcu:Mcu_Init · clocks and reset services>Os:StartOS · enter scheduling>BswM:apply startup policy|Runnable ECU|Inspect reset cause and missing clock readiness
Network initialization|Controller configured|Channel references|Can:Can_Init · set hardware objects>CanIf:CanIf_Init · bind controllers>CanSM:CanSM_Init · prepare networks>ComM:ComM_Init · load user mappings|Ready for requests|Compare generated channel handles
Full communication|Application needs network|User request|ComM:ComM_RequestComMode · aggregate demand>CanSM:CanSM_RequestComMode · request start>CanIf:CanIf_SetControllerMode · request online hardware>ComM:ComM_BusSM_ModeIndication · confirm mode>BswM:evaluate group rule|Enabled traffic under lab policy|Check inhibition and mode indication
Local SW-C transfer|Timing event|Temperature sample|SW-C:write typed value>Rte:generated sender write · update buffer>Rte:generated receiver read · copy snapshot>SW-C:consume temperature|Local value|Check runnable order and initial value
Remote SW-C transfer|Lamp command|Boolean|Rte:generated write>Com:Com_SendSignal · pack>PduR:route I-PDU>CanIf:CanIf_Transmit>Can:Can_Write · transmit>CanIf:CanIf_RxIndication · receiver>PduR:route inward>Com:Com_RxIndication · unpack>Rte:generated read|Remote value|Compare bit positions on both nodes
CAN transmission and reception|Cyclic send|Eight bytes|PduR:PduR_ComTransmit>CanIf:resolve Tx handle>Can:Can_Write · submit frame>Can:Rx controller accepts ID>CanIf:CanIf_RxIndication>PduR:forward data to COM|Delivered I-PDU|Check filters and controller state
Signal packing|New speed|0x1234|Com:Com_SendSignal · apply Intel layout>PduR:carry 34 12 unchanged>Com:remote unpack bytes>Rte:read 4660|Unsigned speed count|A swapped layout yields 0x3412
CAN receive interrupt|Frame accepted|Rx mailbox|Can:ISR reads hardware and flags>CanIf:CanIf_RxIndication · map ID>PduR:PduR_CanIfRxIndication>Com:Com_RxIndication · process or defer|Pending signal update|Check ISR enable and polling alternative
Communication timeout|No new frame|Last reception time|Com:Com_MainFunctionRx · monitor deadline>Com:execute configured timeout action>Rte:deliver substitute>SW-C:apply degraded policy|OFF in this lab|Check timeout and update bits
Bus-off recovery|Controller reports bus-off|Controller ID|Can:detect bus-off>CanIf:CanIf_ControllerBusOff>CanSM:CanSM_ControllerBusOff · manage recovery>CanIf:request controller restart>CanSM:supervise return to service|Recovered channel if healthy|Inspect repeat failures and recovery timers
Sleep and wakeup|Last user releases network|Wake source mask|ComM:request no communication>CanSM:transition bus offline>EcuM:prepare sleep>EcuM:EcuM_SetWakeupEvent · latch source>EcuM:EcuM_ValidateWakeupEvent · confirm|Validated wakeup|Reject unvalidated wakeup by policy
Network management|Network needed|Channel request|ComM:collect requests>Nm:Nm_NetworkRequest>CanNm:CanNm_NetworkRequest · exchange NM PDUs>Nm:Nm_NetworkRelease after demand ends>CanNm:coordinate readiness for sleep|Coordinated release|Find the node keeping NM active
End-to-end protection|New protected sample|Serialized buffer and state|E2E:E2E_P01Protect · add sequence and CRC>Com:send protected bytes>E2E:E2E_P01Check · evaluate receipt>E2E:map result and update E2E_SMCheck|Usability decision|Separate API return from check status
CRC generation and verification|New bytes|31 32 33 34 35 36 37 38 39|Crc:Crc_CalculateCRC8 · compute 4B>Sender:attach checksum>Receiver:select same coverage>Crc:recompute and compare|Match or mismatch|Check polynomial and final XOR
Diagnostic exchange|Tester request|19 02 FF|CanTp:reassemble request>PduR:deliver N-SDU>Dcm:check service and session>Dem:filter event memory>Dcm:assemble 59 response>CanTp:segment if needed|DTC records|Interpret 7F response or transport timeout
DTC storage|Load feedback mismatch|Failed sample|Monitor:report event>Dem:Dem_SetEventStatus · update qualification>Dem:store snapshot per policy>NvM:persist selected event data|Stored event|Check enable conditions and debounce
NvM read and write|Save threshold|RAM block|NvM:NvM_WriteBlock · enqueue>MemIf:MemIf_Write · route>Fee:Fee_Write · map logical record>Fls:Fls_Write · program>NvM:NvM_GetErrorStatus · check job>NvM:NvM_ReadBlock · request restore>MemIf:route read through storage>NvM:complete RAM update|Restored threshold|Inspect CRC and job completion
Watchdog and reset|Cyclic checkpoint|Supervised entity|WdgM:WdgM_CheckpointReached>WdgM:WdgM_MainFunction · evaluate>WdgIf:WdgIf_SetTriggerCondition>Wdg:hardware service under policy>Mcu:inspect reset reason after expiry|Supervision or reset|Measure task jitter before changing limits
XCP measurement and calibration|Master attaches|Matching A2L|Xcp:CONNECT · negotiate>Master:configure DAQ event>Xcp:sample RPM into DTO>Master:request authorized calibration change>Xcp:apply and read back|Updated calibration|Reject wrong build or denied access
Ethernet transmission|Service ready|Typed arguments|SomeIpXf:serialize>PduR:route service data>SoAd:select socket>TcpIp:TcpIp_UdpTransmit · form datagram>EthIf:map Ethernet frame>Eth:submit buffer|Frame transmitted|Distinguish link state from IP assignment
ECU shutdown|Ignition off|Shutdown target|BswM:evaluate shutdown rules>ComM:release network users>NvM:NvM_WriteAll · process selected blocks>BswM:observe completion>EcuM:execute shutdown target|Power off or reset|Handle timeout before removing power`
    .split("\n")
    .map((l) => {
      const [name, trigger, input, path, output, error] = l.split("|");
      return {
        name,
        trigger,
        input,
        steps: path.split(">").map((x) => x.split(":")),
        output,
        error,
      };
    });
