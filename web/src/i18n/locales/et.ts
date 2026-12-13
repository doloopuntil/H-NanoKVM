const et = {
  translation: {
    common: {
      confirm: 'Kinnita',
      cancel: 'Tühista',
      close: 'Sulge',
      help: 'Abi',
      save: 'Salvesta',
      discard: 'Loobu',
      delete: 'Kustuta',
      remove: 'Eemalda',
      actionFailed: 'Toiming ebaõnnestus',
      loading: 'Seadete laadimine seadmest...',
      loadFailed: 'Seadmest ei õnnestunud seadeid laadida',
      retry: 'Proovi uuesti'
    },
    head: {
      desktop: 'Kaugtöölaud',
      login: 'Sisselogimine',
      firstSetup: 'Esmane seadistus',
      terminal: 'Terminal',
      wifi: 'Wi-Fi'
    },
    auth: {
      login: 'Sisselogimine',
      placeholderUsername: 'Kasutajanimi',
      placeholderPassword: 'Parool',
      placeholderPassword2: 'Korda parooli',
      noEmptyUsername: 'Kasutajanimi on nõutav',
      noEmptyPassword: 'Parool on nõutav',
      invalidUser: 'Vale kasutajanimi või parool',
      locked: 'Liiga palju sisselogimiskatseid, proovi hiljem uuesti',
      globalLocked: 'Süsteem on kaitstud, proovi hiljem uuesti',
      error: 'Ootamatu viga',
      changePassword: 'Muuda parooli',
      changePasswordDesc: 'Seadme turvalisuse huvides muuda parool ära',
      differentPassword: 'Paroolid ei ühti',
      illegalUsername: 'Kasutajanimi sisaldab lubamatuid märke',
      illegalPassword:
        'Parool peab olema vähemalt 8 märki ja ei tohi sisaldada jutumärke ega kaldkriipse',
      ok: 'OK',
      cancel: 'Tühista',
      loginButtonText: 'Logi sisse',
      setupTitle: 'Loo administraatori konto',
      setupDescription:
        'Selles seadmes pole veel veebikontot. Jätkamiseks loo esimene administraatori konto.',
      setupRecovery: 'Kui see parool kaob, nõuab taastamine SD-kaardi uuesti kirjutamist',
      setupButtonText: 'Loo konto',
      tips: {
        noPasswordReset:
          'Selles süsteemis ei saa paroole lähtestada, isegi mitte BOOT-nupuga. Kui kaotad oma parooli, kirjuta SD-kaart uuesti ja loo uus konto.',
        change: 'See muudab veebi sisselogimise parooli ja root-parooli SSH-sisselogimiseks'
      },
      placeholderCurrentPassword: 'Praegune parool',
      placeholderNewPassword: 'Uus parool',
      wrongCurrentPassword: 'Praegune parool on vale',
      totp: {
        title: 'Kaheastmeline autentimine',
        prompt: 'Sisesta autentimisrakenduse 6-kohaline kood',
        backupPrompt: 'Sisesta üks oma varukoodidest',
        noEmptyCode: 'Sisesta kood',
        placeholderCode: '6-kohaline kood',
        placeholderBackup: 'Varukood',
        verifyButtonText: 'Kinnita',
        useBackupCode: 'Kasuta varukoodi',
        useAuthenticator: 'Kasuta autentimisrakenduse koodi',
        cancel: 'Tagasi',
        invalidCode: 'See kood ei kehti. Proovi uuesti.'
      }
    },
    wifi: {
      title: 'Wi-Fi',
      description: 'Seadme Wi-Fi seadistamine',
      success: 'Mine seadme juurde ja kontrolli selle võrgu olekut',
      failed: 'Toiming nurjus, proovi uuesti',
      invalidMode:
        'Praegune režiim ei toeta võrgu seadistamist. Mine seadme juurde ja luba Wi-Fi seadistusrežiim.',
      confirmBtn: 'OK',
      finishBtn: 'Valmis',
      ap: {
        authTitle: 'Autentimine on nõutav',
        authDescription: 'Jätkamiseks sisesta AP parool',
        authFailed: 'Vale AP parool',
        passPlaceholder: 'AP parool',
        verifyBtn: 'Kontrolli'
      }
    },
    screen: {
      scale: 'Skaala',
      size: 'Suurus',
      sizeFill: 'Täida aken',
      sizeNative: 'Algsuurus',
      title: 'Ekraan',
      video: 'Videorežiim',
      videoDirectTips: 'Selle režiimi kasutamiseks luba HTTPS menüüs "Seaded > Võrk > Teenused"',
      videoWebrtcBlockedByFirewall:
        'H.264 WebRTC on tulemüürirežiimides Piiratud ja Paranoiline keelatud',
      transferRunningTitle: 'Kas muuta videorežiimi?',
      transferRunningDesc:
        "Videorežiimi muutmine laadib lehe uuesti, mis katkestab käimasoleva image'i üles- või allalaadimise.",
      transferRunningOk: 'Muuda režiimi',
      resolution: 'Eraldusvõime',
      auto: 'Automaatne',
      autoTips:
        'Teatud eraldusvõimetel võib esineda pildi rebenemist või hiire nihkumist, seega muuda kaugmasina eraldusvõimet või keela automaatrežiim',
      fps: 'FPS',
      customizeFps: 'Kohanda',
      quality: 'Kvaliteet',
      qualityLossless: 'Kadudeta',
      qualityHigh: 'Kõrge',
      qualityMedium: 'Keskmine',
      qualityLow: 'Madal',
      frameDetect: 'Kaadrimuutuse tuvastus',
      frameDetectTip: 'Võrdleb kaadreid ja peatab video saatmise, kuni kaugmasina ekraan ei muutu',
      resetHdmi: 'Lähtesta HDMI',
      webrtcConnectionFailed: {
        title: 'WebRTC-ühendus nurjus',
        description: 'Kontrolli võrguühendust või vaheta videorežiimi'
      },
      captureStatus: {
        hdmiError: 'HDMI ekraani viga',
        unsupportedResolution: 'Praegune eraldusvõime pole toetatud',
        retrieving: 'Ekraani hankimine...',
        changingResolution: 'Eraldusvõime vahetamine...',
        updateFailed: 'Ekraani ei saa praegu uuendada',
        videoError: 'Video kuvamise viga',
        noHdmi: 'HDMI signaali ei tuvastatud',
        unavailable: 'Ekraani ei saa praegu kuvada'
      }
    },
    keyboard: {
      title: 'Klaviatuur',
      paste: 'Kleebi',
      tips: 'Toetatud on ainult standardsed klaviatuuri tähed ja sümbolid',
      placeholder: 'Kleebitav tekst',
      local: 'Mobiiliklaviatuur',
      virtual: 'Ekraaniklaviatuur',
      readClipboard: 'Loe lõikepuhvrist',
      clipboardPermissionDenied: 'Lõikepuhvri luba keelati, luba brauseris lõikepuhvri kasutamine',
      clipboardReadError: 'Lõikepuhvri lugemine nurjus',
      dropdownEnglish: 'Inglise keel',
      dropdownGerman: 'Saksa keel',
      dropdownFrench: 'Prantsuse keel',
      dropdownRussian: 'Vene keel',
      dropdownKorean: 'Korea keel',
      dropdownJapanese: 'Jaapani keel',
      dropdownSpanish: 'Hispaania keel',
      dropdownItalian: 'Itaalia keel',
      localInput: 'Mobiilse klaviatuuri sisend',
      shortcut: {
        title: 'Kiirklahvid',
        custom: 'Kohandatud',
        capture: 'Klõpsa siia kiirklahvi salvestamiseks',
        clear: 'Tühjenda',
        save: 'Salvesta',
        captureTips:
          'Süsteemitaseme klahvide, näiteks Windowsi klahvi, salvestamiseks on vaja täisekraani luba',
        enterFullScreen: 'Lülita täisekraanirežiim',
        removeConfirm: 'Eemaldada see kiirklahv?'
      },
      leaderKey: {
        title: 'Juhtklahv',
        desc: 'Möödu brauseri piirangutest ja saada süsteemi kiirklahvid otse kaugmasinale.',
        simultaneous: {
          title: 'Samaaegne režiim',
          desc1: 'Hoia juhtklahvi all ja vajuta seejärel kiirklahvi.',
          desc2: 'Intuitiivne, kuid võib süsteemi kiirklahvidega konflikti minna.'
        },
        sequential: {
          title: 'Järjestikune režiim',
          desc1: 'Vajuta juhtklahvi → vajuta kiirklahvi järjest → vajuta juhtklahvi uuesti.',
          desc2: 'Nõuab rohkem samme, kuid väldib täielikult süsteemikonflikte.'
        },
        tip: 'Määramisel toimib see klahv ainult kiirklahvi päästikuna',
        placeholder: 'Vajuta juhtklahvi',
        shiftRight: 'Parem Shift',
        ctrlRight: 'Parem Ctrl',
        metaRight: 'Parem Win',
        metaRightMac: 'Parem Cmd',
        recorder: {
          rec: 'REC',
          activate: 'Aktiveeri klahvid',
          input: 'Vajuta kiirklahvi'
        }
      }
    },
    mouse: {
      title: 'Hiir',
      cursor: 'Kursori stiil',
      default: 'Vaikekursor',
      cell: 'Lahtri kursor',
      text: 'Tekstikursor',
      grab: 'Haaramise kursor',
      hide: 'Peida kursor',
      mode: 'Hiire režiim',
      absolute: 'Absoluutne režiim',
      relative: 'Suhteline režiim',
      direction: 'Kerimise suund',
      scrollUp: 'Keri üles',
      scrollDown: 'Keri alla',
      speed: 'Kerimise kiirus',
      sensitivity: 'Kursori kiirus',
      sensitivityDesc:
        'Desktopi relatiivse režiimi jaoks: väiksemad väärtused vähendavad hosti hiirekiirendusest tekkivat nihet',
      fast: 'Kiire',
      slow: 'Aeglane',
      mobile: {
        touchSync: 'TouchSync',
        touchSyncDesc:
          'Liiguta sõrme KVM-alal ükskõik kus; kaugkursor hoiab puudutuste vahel oma asukohta ja püsib absoluutse HID-iga sünkroonis'
      },
      requestPointer: 'Kasutusel on suhteline režiim, hiirekursori saamiseks klõpsa töölaual',
      resetHid: 'Lähtesta HID',
      hidOnly: {
        title: 'HID-Only režiim',
        enableDesc:
          'Virtuaalne ketas ja virtuaalvõrk lülitatakse välja ning image-failide haakimine keelatakse. Seade taaskäivitub režiimi rakendamiseks.',
        disableDesc: 'Seade taaskäivitub režiimi rakendamiseks.',
        enable: 'Luba HID-Only režiim',
        enableConfirmTitle: 'Kas lubada HID-Only režiim?',
        disable: 'Keela HID-Only režiim',
        disableConfirmTitle: 'Kas keelata HID-Only režiim?'
      }
    },
    image: {
      title: 'Image failid',
      loading: 'Laadimine...',
      empty: 'Midagi ei leitud',
      mountMode: 'Ühenda kui',
      mount: 'Ühenda',
      orDownload: 'Või laadi alla lingilt',
      keepRunning:
        'Selle akna võib sulgeda. Ülekanne jätkub ja selle edenemine kuvatakse image-failide loendis.',
      massStorage: 'Massmälu',
      cdRom: 'CD-ROM',
      mountFailed: 'Ühendamine nurjus',
      mountDesc:
        'Mõnes süsteemis tuleb enne image ühendamist kaugmasinas virtuaalne ketas eemaldada',
      diskOnWarn:
        "Image'i ühendamine lülitab virtuaalse ketta välja, nii et arvuti ei pääse enam ligi kataloogile /data.",
      diskOffWarn:
        "Virtuaalne ketas on välja lülitatud, seega image'i ühendamine lülitab selle sisse. Arvuti tuvastab oma USB-seadmed uuesti.",
      unmountFailed: 'Eemaldamine nurjus',
      unmountDesc: 'Mõnes süsteemis tuleb enne image eemaldamist see kaugmasinas käsitsi väljutada',
      forceEject: 'Sunni väljutamine',
      forceEjectConfirmTitle: 'Kas sundida image-faili väljutamist?',
      forceEjectConfirm:
        'Kaugmasin on optilise draivi lukustanud. Sunnitud väljutamine katkestab virtuaalse USB-seadme ühenduse korraks, mistõttu klaviatuur ja hiir võivad ajutiselt lahti ühenduda.',
      usbReconnect: 'Ühenda USB uuesti',
      usbReconnectConfirmTitle: 'Kas ühendada USB uuesti?',
      usbReconnectConfirm:
        'Kasuta seda ainult siis, kui kaugmasin ei märganud andmekandja vahetust. Klaviatuur ja hiir võivad korraks lahti ühenduda.',
      usbReconnectSuccess: 'USB ühendati uuesti',
      usbReconnectFailed: 'USB taasühendamine nurjus',
      addImage: 'Lisa image-fail',
      fromUrl: 'URL-ist',
      fromFile: 'Failist',
      turnOff: 'Lülita välja',
      deleteDiskShared: 'Imaget ei saa kustutada, kui virtuaalne ketas on sisse lülitatud.',
      eject: 'Väljuta',
      download: 'Laadi alla',
      upload: 'Laadi üles',
      mountTitle: 'Ühenda image-fail',
      mountConfirmTitle: 'Kas ühendada image-fail?',
      deleteTitle: 'Kustuta image-fail',
      deleteConfirm: 'Kustutada see image?',
      tips: {
        title: 'Kuidas üles laadida',
        webNote:
          'Virtuaalne ketas peab olema välja lülitatud. Kui see on sees, pakub dialoog selle välja lülitamist.',
        web1: 'Vali Lisa image-fail ning lohista fail kasti või klõpsa kastil, et fail valida.',
        web2:
          'Või sisesta link, millelt image alla laadida. ISO kaugallalaadimine peab olema sisse lülitatud menüüs Seaded > Kasutaja > Eelistused. SHA-256 kontrollsumma on valikuline ja kontrollib allalaadimist.',
        web3: 'Vali Laadi üles või Laadi alla. Edastus jätkub ka siis, kui dialoogi sulged.',
        usb1: 'Ühenda seade arvutiga USB kaudu.',
        usb2: 'Veendu, et virtuaalne ketas on ühendatud kohas Seaded > Seade > Virtuaalne ketas.',
        usb3: 'Ava arvutis virtuaalne ketas ja kopeeri image fail virtuaalse ketta juurkausta.',
        scp1: 'Veendu, et seade ja arvuti on samas kohalikus võrgus.',
        scp2: 'Ava arvutis terminal ja kasuta SCP käsku image faili üleslaadimiseks seadme /data kausta.',
        scp3: 'Näide: scp sinu-image-tee root@seadme-ip:/data',
        tfCard: 'SD-kaart',
        tf1: 'See meetod töötab ainult Linuxis.',
        tf2: 'Võta SD-kaart seadmest välja. FULL versiooni puhul võta enne korpus lahti.',
        tf3: 'Sisesta SD-kaart kaardilugejasse ja ühenda see arvutiga.',
        tf4: 'Kopeeri image fail SD-kaardi /data kausta.',
        tf5: 'Sisesta SD-kaart seadmesse.'
      }
    },
    script: {
      title: 'Skriptid',
      upload: 'Laadi üles',
      run: 'Käivita',
      runBackground: 'Käivita taustal',
      runFailed: 'Käivitamine nurjus',
      delDesc: 'Kustutada see fail?',
      delete: 'Kustuta',
      close: 'Sulge',
      unlockDesc:
        'Skriptid töötavad seadmes root-õigustes. Skripti asendamiseks või käivitamiseks sisestage veebikonto parool.',
      unreviewedTitle: 'Kas käivitada kontrollimata skript?',
      unreviewedDesc:
        'See skript on uus või asendati pärast viimast käivitamist. Selle võis üles laadida igaüks, kellel on see seanss, nii et vaadake see enne root-õigustes käivitamist terminalis üle.',
      terminalRequired:
        'Skriptid vajavad juurdepääsu veebiterminalile. Lubage esmalt terminal seadetes.'
    },
    terminal: {
      title: 'Terminal',
      device: 'Seadme terminal',
      serial: 'Jadapordi terminal',
      unlockTitle: 'Ava terminal',
      unlockDesc: 'Terminaliseansi alustamiseks sisesta veebikonto parool',
      unlock: 'Ava',
      unlockFailed: 'Terminali avamine nurjus',
      invalidCredentials: 'Vale kasutajanimi või parool',
      locked: 'Liiga palju katseid, proovi hiljem uuesti',
      sessionClosed: 'Terminaliseanss suleti. Ühendumiseks ava uuesti.',
      sessionError: 'Terminaliühendus nurjus. Proovi uuesti avada.',
      serialPort: 'Jadaport',
      serialPortPlaceholder: 'Näiteks /dev/ttyS1',
      baudrate: 'Boodikiirus',
      parity: 'Paarsus',
      parityNone: 'Puudub',
      parityEven: 'Paaris',
      parityOdd: 'Paaritu',
      flowControl: 'Vookontroll',
      flowControlNone: 'Puudub',
      flowControlSoft: 'Tarkvaraline',
      flowControlHard: 'Riistvaraline',
      dataBits: 'Andmebitid',
      stopBits: 'Stopbitid',
      open: 'Ava terminal'
    },
    wol: {
      title: 'Wake-on-LAN',
      sent: 'Käsk saadetud',
      input: 'MAC-aadress',
      wake: 'Äratus',
      showAddress: 'Näita aadressi',
      showName: 'Näita nime',
      rename: 'Nimeta ümber',
      removeConfirm: 'Eemaldada see aadress?'
    },
    download: {
      input: 'Kaug-image URL',
      ok: 'OK',
      disabled:
        "Image'e ei saa praegu alla laadida ega üles laadida, sest salvestusruum pole kirjutatav. Kui image on ühendatud, ühenda see lahti ja lülita seejärel virtuaalne ketas välja, et salvestusruum oleks taas kirjutatav.",
      diskShared: "Lülita virtuaalne ketas välja, et kasutada image'i allalaadimist",
      mountedImage: 'See image on ühendatud, enne sama nimega faili üleslaadimist eemalda see',
      uploadbox: 'Lohista fail siia või klõpsa valimiseks',
      inputfile: 'Image-fail',
      NoISO: 'Image puudub',
      complete: 'Allalaadimine lõpetatud',
      uploadComplete: 'Üleslaadimine lõpetatud',
      downloading: 'Allalaadimine',
      uploading: 'Üleslaadimine',
      failed: 'Edastus nurjus',
      uploadFailed: 'Üleslaadimine nurjus',
      stalled: 'Edastus jäi seisma, kontrolli ühendust ja proovi uuesti',
      canceled: 'Üleslaadimine tühistati',
      downloadCanceled: 'Allalaadimine tühistati',
      cancel: 'Tühista',
      remoteDisabled: 'ISO kaugallalaadimine on keelatud menüüs Seaded > Kasutaja > Eelistused',
      remoteFailed: 'ISO kaugallalaadimine nurjus',
      sha256: 'Valikuline SHA-256 kontrollsumma',
      sha256Placeholder: 'Sisesta 64-märgiline SHA-256 kontrollsumma',
      invalidSHA256: 'SHA-256 peab olema 64-märgiline kuueteistkümnendsüsteemi sõne',
      checksumFailed: 'Allalaadimine nurjus: SHA-256 kontroll ebaõnnestus'
    },
    power: {
      title: 'Toide',
      showConfirm: 'Kinnitus',
      showConfirmTip: 'Toimingud toitega nõuavad lisakinnitust',
      reset: 'Lähtesta',
      powerShort: 'Toitenupp: lühike vajutus',
      powerLong: 'Toitenupp: pikk vajutus',
      resetConfirm: 'Vajutada lähtestusnuppu?',
      powerConfirm: 'Vajutada toitenuppu?',
      okBtn: 'Jah',
      cancelBtn: 'Ei'
    },
    settings: {
      title: 'Seaded',
      about: {
        title: 'Teave',
        information: 'Teave',
        ip: 'IP-aadress',
        mdns: 'Kohalik aadress',
        application: 'Rakenduse versioon',
        uptime: 'Tööaeg',
        community: 'Kogukond',
        credit: 'Põhineb Sipeedi <a1>NanoKVM-il</a1> ja woffko <a2>Hardened NanoKVM-il</a2>',
        creditPerformance: 'Jõudlusparandused projektist <a1>NanoKVM OS</a1>, autor dormancygrace',
        hostname: 'Seadme nimi',
        changeIn: 'Muuda seda asukohas {{path}}',
        updateIn: 'Uuenda seda asukohas {{path}}',
        toggleIn: 'Lülita sisse või välja asukohas {{path}}'
      },
      appearance: {
        title: 'Eelistused',
        display: 'Kuva',
        language: 'Keel',
        languageDesc: 'Kasutajaliidese keel',
        webTitle: 'Veebi pealkiri',
        webTitleDesc: 'Brauseri kaardil kuvatav pealkiri',
        deviceWide: 'Kehtib kogu seadmele, mitte ainult sellele kontole',
        layoutMode: 'Liidese paigutus',
        layoutModeDesc: 'Kasuta selles brauseris telefoni-/puutepaigutust',
        layoutAuto: 'Automaatne',
        layoutMobile: 'Telefon',
        keyboard: 'Klaviatuur',
        keyboardLanguage: 'Ekraani keel',
        keyboardLanguageDesc: 'Ekraaniklaviatuuri paigutus',
        keyboardSystem: 'Ekraani süsteem',
        keyboardSystemDesc: 'Windowsi või Maci muutjaklahvid',
        menuBar: {
          title: 'Menüüriba',
          mode: 'Kuvarežiim',
          modeDesc: 'Kuidas menüüriba kuvatakse',
          modeOff: 'Väljas',
          modeAuto: 'Automaatne peitmine',
          modeAlways: 'Alati nähtav',
          keyboardLedStatus: 'Klaviatuuri lukustusnäidikud',
          keyboardLedStatusDesc: 'Kuva kaugarvuti Num Locki, Caps Locki ja Scroll Locki olek',
          icons: 'Alammenüü ikoonid',
          terminalWarningTitle: 'Kas lubada veebiterminal?',
          terminalWarningDesc:
            'Terminal annab brauserist seadme üle täieliku kontrolli. Luba see ainult usaldusväärses võrgus ja lülita pärast kasutamist välja.',
          terminalWarningConfirm: 'Luba',
          remoteDownload: 'Laadi kaug-ISO alla',
          remoteDownloadWarningTitle: 'Kas lubada ISO kaugallalaadimine?',
          remoteDownloadWarningDesc:
            'Seade laadib lingilt alla ISO ja salvestab selle kausta /data. Luba see ainult usaldusväärsete linkide jaoks ja lülita pärast kasutamist välja.',
          remoteDownloadWarningConfirm: 'Luba'
        }
      },
      keyboardLedStatus: {
        groupLabel: 'Kaugklaviatuuri lukustuste olek',
        indicatorLabel: '{{label}}: {{state}}',
        numLock: 'Num Lock',
        numLockShort: 'Num',
        capsLock: 'Caps Lock',
        capsLockShort: 'Caps',
        scrollLock: 'Scroll Lock',
        scrollLockShort: 'Scr',
        on: 'Sees',
        off: 'Väljas',
        unknown: 'Teadmata'
      },
      device: {
        title: 'Seade',
        minutes: 'min',
        sections: {
          general: 'Üldine',
          connectivity: 'Ühenduvus',
          hostConnection: 'Hostiühendus',
          inputOutput: 'Sisend ja väljund'
        },
        oled: {
          title: 'OLED-i ajalõpp',
          description: 'Tegevusetuse aeg enne OLED-ekraani väljalülitumist',
          keepOn: 'OLED alati sees',
          keepOnDescription: 'Ära lülita OLED-ekraani kunagi välja'
        },
        ssh: {
          description: 'Luba kaugsisselogimine SSH kaudu',
          tip: 'Enne selle valiku sisselülitamist määrake tugev parool asukohas Kasutaja > Profiil > Parool'
        },
        sshKeys: {
          section: 'SSH-võtmed',
          passwordLogin: 'Parooliga sisselogimine',
          on: 'Sees',
          off: 'Väljas',
          passwordLoginOnDesc:
            'Lülitub välja, kui mõni SSH-võti on lisatud või kaheastmeline autentimine on sees',
          passwordLoginOffDesc:
            'Väljas, kuni mõni SSH-võti on lisatud või kaheastmeline autentimine on sees, nii et SSH võtab vastu ainult võtmeid',
          unnamed: 'Nimeta võti',
          options: 'Valikud',
          removeConfirm: 'Kas eemaldada see võti?',
          add: 'Avalik võti',
          addDesc: 'Arvuti, millel on vastav privaatvõti, saab sisse logida kasutajana root',
          addButton: 'Lisa',
          addTitle: 'Lisa SSH-võti',
          addHelp:
            'Kleebi ühenduva arvuti avalik võti, näiteks faili ~/.ssh/id_ed25519.pub sisu. Silt on valikuline.',
          labelPlaceholder: 'Silt',
          lockout:
            'Kuni kaheastmeline autentimine on sees, võtab SSH vastu ainult võtmeid, aga ühtegi võtit pole lisatud. Lisa võti, et SSH kaudu sisse logida.'
        },
        swap: {
          title: 'Swap',
          description: 'Kasuta swap-faili, kui mälu hakkab otsa saama',
          size: 'Swapi suurus',
          sizeDescription: 'Swap-faili suurus',
          tip: 'Selle funktsiooni lubamine võib lühendada SD-kaardi kasutusiga'
        },
        mouseJiggler: {
          title: 'Hiire liigutaja',
          description: 'Takista kaugmasinal unerežiimi minna',
          disable: 'Keela',
          absolute: 'Absoluutne režiim',
          relative: 'Suhteline režiim'
        },
        sessionLock: {
          title: 'Seansi lukustus',
          description: 'Nõua pärast seda aega uuesti sisselogimist'
        },
        mdns: {
          description: 'Võimaldab seadmega ühenduda selle .local-nime kaudu',
          tip: 'Pole vaja, kui ühendud IP-aadressi kaudu või võrgu DNS lahendab hostinime juba'
        },
        hdmi: {
          description: 'Luba HDMI/monitori väljund',
          idleTimeoutTitle: 'Salvestuse jõudeaja piirang',
          idleTimeoutDescription: 'Vaatajateta aeg enne HDMI salvestuse peatumist'
        },
        hidOnly: 'HID-Only režiim',
        hidOnlyDesc: 'Parandab ühilduvust hostiga, kui hiir või klaviatuur lakkab reageerimast',
        hidOnlyTip: 'Virtuaalseadmed peatuvad ja alles jäävad vaid klaviatuur ja hiir',
        disk: 'Virtuaalne ketas',
        diskDesc: 'Ühenda SD-kaart kaugmasinasse',
        diskLocked: 'Väljas, kui image on ühendatud, ja lubamine tühistab ühenduse',
        diskEnable: 'Luba virtuaalne ketas',
        diskEnableConfirmTitle: 'Kas lubada virtuaalne ketas?',
        networkChange: 'Muuda virtuaalset võrku',
        networkChangeConfirmTitle: 'Kas muuta virtuaalset võrku?',
        diskCancelMount: "Virtuaalse ketta lubamine tühistab ühendatud image'i.",
        networkCancelMount:
          "Virtuaalse võrgu muutmine taaskäivitab USB-ühenduse. See tühistab ühendatud image'i ja lubab virtuaalse ketta.",
        diskTransferRunning:
          "Käimas on image'i edastus. Oota selle lõppu, enne kui lubad virtuaalse ketta.",
        network: 'Virtuaalne võrk',
        networkDesc: 'Ühenda virtuaalne võrgukaart kaugmasinas',
        usbWakeup: 'USB äratus',
        usbWakeupDesc: 'Luba klaviatuuri või hiire sündmustel kaughost äratada',
        usbWakeupTip: 'Lülita välja, kui host logib korduvaid USB wakeup teateid',
        hostname: {
          description: 'Selle seadme nimi võrgus',
          reachable: 'Ligipääsetav kohtvõrgus aadressil {{address}}'
        },
        rebootRequired: 'Vajalik taaskäivitus',
        rebootPending: 'Taaskäivitus vajalik: {{reasons}}',
        rebootReasons: {
          systemUpdate: 'Süsteemiuuendus'
        },
        reboot: 'Taaskäivita',
        rebootDesc: 'Taaskäivitada seade?',
        poweroff: 'Lülita välja',
        poweroffDesc: 'Lülitada seade välja?'
      },
      network: {
        title: 'IP & DNS',
        connection: 'Ühendus',
        configuration: 'Seadistus',
        wifi: {
          title: 'Wi-Fi',
          description: 'Seadista Wi-Fi',
          apMode: 'AP režiim on lubatud, ühenda Wi-Fi-ga QR-koodi skannides',
          connect: 'Liitu Wi-Fi-ga',
          connectDesc1: 'Sisesta võrgu nimi ja parool.',
          disconnect: 'Katkesta ühendus selle võrguga?',
          disconnectBtn: 'Katkesta ühendus',
          connected: 'Ühendatud',
          ssid: 'Võrgu nimi',
          password: 'Parool',
          joinBtn: 'Liitu'
        },
        tls: {
          description: 'Edasta liides HTTPS-i kaudu',
          tip: 'HTTPS võib latentsust suurendada, eriti MJPEG-videorežiimis',
          restartTitle: 'Kas taaskäivitada server?',
          restartDesc:
            'Protokolli muutmine taaskäivitab serveri. Brauser liigub uuele aadressile {{seconds}} sekundi pärast:',
          restartOk: 'Rakenda ja taaskäivita',
          confirmTitle: 'Kas jätta uus protokoll?',
          confirmDesc:
            'Server kasutab nüüd protokolli {{protocol}}. Kui sa seda ei jäta, naaseb see {{seconds}} sekundi pärast eelmise protokolli juurde.',
          confirmKeep: 'Jäta',
          confirmRevert: 'Mine tagasi',
          reverting:
            'Naaseb eelmise protokolli juurde. Brauser liigub sellele aadressile {{seconds}} sekundi pärast.',
          certTitle: 'Kas säilitada uus sertifikaat?',
          certDesc:
            'Server kasutab nüüd uut sertifikaati. Kui te seda ei säilita, naaseb see {{seconds}} sekundi pärast eelmise juurde.',
          certReverted: 'Eelmine sertifikaat on tagasi'
        },
        trustedProxies: {
          section: 'Pöördpuhverserver',
          title: 'Usaldusväärsed puhverserverid',
          description:
            'Pöördpuhverserverid, mida seade usaldab kliendi aadressi ja protokolli teatamisel',
          tip: 'Loendis olev puhverserver määrab, millise kliendiaadressi sisselogimispiirang ja logi registreerivad, seega lisage ainult enda hallatavaid puhverservereid',
          none: 'Puudub',
          edit: 'Muuda',
          editRow: 'Puhverserverite loend',
          editTitle: 'Muuda usaldusväärseid puhverservereid',
          editDescription: 'Lisa loendisse puhverservereid või eemalda neid',
          dialogDescription:
            'Sisesta iga pöördpuhverserver nii, nagu see seade seda näeb, aadressi või vahemikuna, näiteks 10.0.0.0/24. Seade usaldab seda, mida loendis olev server kliendi kohta teatab, seega lisa ainult servereid, mida sa kontrollid.'
        },
        certificate: {
          title: 'Sertifikaat',
          desc: 'HTTPS-sertifikaadi allikas',
          requesting: 'Sertifikaati taotletakse',
          selfSigned: 'Iseallkirjastatud',
          domain: 'Sertifikaadi domeen',
          domainDesc:
            'Peab osutama sellele seadmele ja port 443 peab olema internetist ligipääsetav',
          domainTailscale: 'Määranud Tailscale sellele seadmele',
          domainTip: 'Lülitage Avalik veebipääs sisse asukohas Võrk > Tulemüür, et see seade oleks internetist kättesaadav',
          domainInvalid: 'Kasutage täielikku domeeninime, näiteks kvm.example.org',
          email: 'Sertifikaadi e-post',
          emailDesc: "Valikuline, Let's Encrypti teadete jaoks",
          emailInvalid: 'Kasutage aadressi kujul nimi@example.org',
          validUntil: 'Sertifikaat kehtib kuni',
          valid: 'Kehtiv',
          expiresSoon: 'Aegub peagi',
          expired: 'Aegunud',
          lastRenewal: 'Sertifikaat viimati uuendatud',
          renewed: 'Uuendatud',
          failed: 'Ebaõnnestus',
          renewNow: 'Sertifikaadi uuendamine',
          renewNowDesc: 'Taotle uus sertifikaat ootamata',
          renewBtn: 'Uuenda',
          applyTitle: 'Muuda sertifikaati',
          applyOk: 'Rakenda',
          applyAcme:
            "Seade taotleb Let's Encryptilt sertifikaati. Let's Encrypt ühendub kontrollimiseks internetist pordiga 443, mis võib võtta kuni minuti. Kui taotlus ebaõnnestub, jääb praegune sertifikaat kasutusse.",
          applyTailscale:
            "Seade hangib sertifikaadi Tailscale'ilt, mis võib võtta kuni minuti. Kui taotlus ebaõnnestub, jääb praegune sertifikaat kasutusse.",
          applySelfSigned:
            'Seade naaseb oma iseallkirjastatud sertifikaadi juurde. Brauserid hoiatavad selle eest.',
          openTitle: 'Kas avada uus aadress?',
          openDesc:
            'Sertifikaat on valmis. Avage allolev aadress ja logige sisse, et see säilitada. Ilma kinnituseta 3 minuti jooksul naaseb eelmine sertifikaat.',
          openOk: 'Ava',
          blockedClock: 'Sertifikaate ei saa taotleda enne, kui seadme kell on sünkroonitud',
          blockedParanoid: "Tulemüüri režiim Paranoid blokeerib Tailscale'i ja Let's Encrypti sertifikaadid",
          tailscaleUnavailable:
            "Tailscale'i sertifikaat pole saadaval, sest Tailscale ei tööta või tailnetis pole HTTPS-sertifikaadid lubatud"
        },
        dns: {
          title: 'DNS',
          description: 'Seadme DNS-serverite seadistamine',
          ipv4Title: 'IPv4',
          ipv4Description: 'Juhtmega liidese IPv4-aadressi seadistamine',
          servers: 'Serverid',
          dhcp: 'DHCP',
          manual: 'Käsitsi',
          apply: 'Rakenda',
          invalid: 'Sisesta kehtiv IPv4- või IPv6-aadress',
          invalidNetwork: 'Sisesta kehtiv IPv4-aadress, alamvõrgu mask ja ruuter',
          saved: 'DNS-i seaded salvestatud',
          redirecting: 'Võrguseaded salvestatud. Avan uut aadressi...',
          saveFailed: 'DNS-i seadete salvestamine nurjus',
          unsaved: 'Salvestamata muudatused',
          maxServers: 'Lubatud on kuni {{count}} DNS-serverit',
          dhcpServersDescription: 'DNS-serverid saadakse automaatselt DHCP kaudu',
          manualServersDescription: 'IPv4 ja IPv6 serverid on toetatud',
          interface: 'Liides',
          ipAddress: 'IP-aadress',
          subnetMask: 'Alamvõrgu mask',
          router: 'Ruuter'
        },
        ipv6: {
          title: 'IPv6',
          description: 'Juhtmega liidese IPv6-aadressi seadistamine',
          disabled: 'Keelatud',
          slaac: 'SLAAC',
          dhcpv6: 'DHCPv6',
          manual: 'Käsitsi',
          interface: 'Liides',
          state: 'Olek',
          router: 'Ruuter',
          addresses: 'Aadressid',
          dhcpv6Client: 'DHCPv6 klient',
          notInstalled: 'Pole paigaldatud',
          ipAddress: 'IPv6-aadress',
          prefix: 'Prefiks',
          invalidManual: 'Sisesta kehtiv IPv6-aadress, prefiks ja ruuter',
          clientMissing:
            'DHCPv6 klient pole paigaldatud. Paigalda kõigepealt vastav raw süsteemiuuendus.',
          saved: 'IPv6 seaded salvestatud',
          saveFailed: 'IPv6 seadete salvestamine nurjus',
          unsaved: 'Salvestamata muudatused'
        }
      },
      system: {
        title: 'Süsteem',
        performance: {
          processor: 'Protsessor',
          overdrive: {
            title: 'Ülekiirendus',
            description: 'Käivita tootja määratud kõrgemate protsessori ja video taktsagedustega',
            tip: 'Kui seade ülekiirendusega ei käivitu, tuleb SD-kaart uuesti kirjutada',
            unavailable: 'Pole selles süsteemipildis',
            keepTitle: 'Overdrive pärast värskendusi',
            keepDescription:
              'Süsteemivärskendus viib seadme tagasi standardsagedustele, kui see pole sisse lülitatud',
            confirmTitle: 'Kas lülitada ülekiirendus sisse?',
            confirmText:
              'Kui seade ülekiirendusega ei käivitu, peate selle taastamiseks SD-kaardi uuesti kirjutama. Muudatus rakendub pärast järgmist taaskäivitust.',
            confirmOk: 'Luba'
          },
          watchdog: {
            title: 'Riistvaraline valvekoer',
            description: 'Taaskäivita seade automaatselt, kui see lõpetab vastamise',
            unavailable: 'Pole selles süsteemitõmmises',
            notRunning: 'Praegu ei tööta',
            lastRestart: 'Viimane taaskäivitus',
            lastRestartCaption: 'Viimane põhjus, miks süsteem taaskäivitus',
            reasonPowerOn: 'Toite sisselülitus',
            reasonRestart: 'Taaskäivitus soovitud',
            reasonWatchdog: 'Valvekoera lähtestus',
            reasonOverheat: 'Ülekuumenemiskaitse',
            reasonUnknown: 'Teadmata'
          },
          recovery: 'Taaste',
          memory: 'Mälu'
        },
        monitor: {
          processorClock: 'CPU alamsüsteem',
          videoClock: 'Video alamsüsteem',
          videoClockCaption: 'Video taktsagedus',
          cpuClockCaption: 'CPU taktsagedus',
          overdrive: 'Ülekiirendus',
          temperature: 'Protsessori temperatuur',
          lastMinutes: 'Viimased 5 minutit',
          ram: 'RAM',
          off: 'Väljas',
          ramHistory: 'RAM-i kasutus',
          cpuLoad: 'Protsessori koormus',
          cpuLoadCaption: 'Kasutaja {{user}} protsenti, süsteem {{system}} protsenti',
          cpuUtilization: 'Protsessori kasutus',
          swapUtilization: 'Saalimisruumi kasutus',
          swapSizeLastMinutes: '{{size}}, viimased 5 minutit',
          percent: '{{percent}} protsenti',
          percentUsed: '{{percent}} protsenti kasutusel',
          sizeOf: '{{used}} / {{total}}',
          systemPartition: 'Süsteemipartitsioon',
          dataPartition: 'Andmepartitsioon',
          unavailable: 'Pole saadaval',
          noReadings: 'Seade ei anna mõõtmistulemusi',
          refresh: 'Uueneb iga sekund, kui see leht on avatud'
        },
        sections: {
          time: 'Aeg',
          firewall: 'Tulemüür',
          systemLog: 'Logimine',
          performance: 'Jõudlus',
          monitor: 'Seire',
          services: 'Teenused',
          webInterface: 'Turvaline veebipääs'
        },
        time: {
          saveFailed: 'Ajaseadete salvestamine nurjus',
          saved: 'Ajaseaded salvestatud',
          syncFailed: 'Aja sünkroonimine nurjus',
          synced: 'Aeg sünkroonitud',
          invalidServers: 'Sisesta vähemalt üks NTP-server',
          maxServers: 'Lubatud on kuni {{count}} NTP-serverit',
          refresh: 'Värskenda',
          syncNowTitle: 'Aja sünkroniseerimine',
          syncNow: 'Sünkroniseeri',
          syncNowDesc: 'Sea kell NTP-serveritest kohe',
          save: 'Salvesta',
          ntp: {
            title: 'NTP',
            description: 'Sünkrooni seadme aeg seadistatud NTP-serveritest'
          },
          networkTime: 'Võrguaeg',
          clock: {
            title: 'Kell',
            description: 'Määra logides ja UI-s kasutatav kohalik ajavöönd',
            current: 'Praegune aeg',
            timezone: 'Ajavöönd'
          },
          servers: {
            title: 'NTP-serverid',
            description:
              'Kasuta avalikke vaikeservereid, kohalikku ruuterit või enda NTP-servereid',
            useRouter: 'Kasuta ruuterit',
            useDefaults: 'Kasuta vaikeväärtusi',
            presets: 'Serverite eelseaded',
            presetsDesc: 'Asenda serverite loend eelseadega'
          }
        },
        firewall: {
          saveFailed: 'Tulemüüri seadete rakendamine nurjus',
          saved: 'Tulemüüri seaded rakendatud',
          enableHttpsFirst: 'Luba HTTPS enne tulemüüri režiimi Piiratud või Paranoiline lubamist',
          httpsRequired:
            'Režiimid Piiratud ja Paranoiline on keelatud, kuni HTTPS on lubatud menüüs Võrk > Teenused',
          mode: {
            title: 'Tulemüüri režiim',
            baseline: 'Baas',
            baselineDesc:
              'Avatud ühilduvusprofiil. Tulemüür töötab, kuid sissetulevaid allikaid ei piirata. Kasuta ainult usaldusväärsetes võrkudes.',
            moderate: 'Mõõdukas',
            moderateDesc:
              'Vaikeprofiil. Säilitab režiimi Baas teenused, kuid võtab uusi sissetulevaid ühendusi vastu ainult privaatsetest, link-local või loopback vahemikest. Väljaminev juurdepääs jääb avatuks.',
            restricted: 'Piiratud',
            restrictedDesc:
              'Ainult kohalik HTTPS ja SSH ning väljaminev DNS, NTP, syslog ja veebipõhised uuendused. DHCP ja oluline IPv6 liiklus jäävad kättesaadavaks. WebRTC on blokeeritud.',
            paranoid: 'Paranoiline',
            paranoidDesc:
              'Ainult kohalik HTTPS-juurdepääs. Blokeerib SSH, HTTP, veebipõhised uuendused ja muud väljuvad võrgufunktsioonid. Võrguühenduseta uuenduste üleslaadimine ja juba ettevalmistatud paigaldused jäävad kättesaadavaks.',
            current: 'Praegune',
            default: 'Vaikimisi',
            localOnly: 'Ainult kohalik',
            openTag: 'Sisenev avatud',
            httpsRequiredTag: 'HTTPS nõutav',
            outboundOpen: 'Väljuv avatud',
            outboundLimited: 'Väljuv piiratud',
            httpsOnly: 'Ainult HTTPS'
          },
          moderate: {
            apply: 'Lülitu režiimile Mõõdukas',
            confirmTitle: 'Kas lülituda režiimile Mõõdukas?',
            confirmDesc:
              'Seadmega saavad uusi ühendusi luua ainult kohtvõrgu seadmed. Väljuv liiklus jääb avatuks.'
          },
          restricted: {
            enable: 'Lülitu režiimile Piiratud',
            confirmTitle: 'Kas lülituda režiimile Piiratud?',
            confirmDesc:
              'HTTPS-i ja SSH-d pääsevad kasutama ainult kohaliku võrgu seadmed. Väljuv DNS, kellaaja sünkroonimine, logid ja värskendused töötavad edasi. WebRTC ja kogu muu liiklus blokeeritakse.'
          },
          paranoid: {
            enable: 'Lülitu režiimile Paranoiline',
            confirmTitle: 'Kas lülituda režiimile Paranoiline?',
            confirmDesc:
              'Lahti jääb ainult HTTPS kohalikust võrgust. SSH, veebivärskendused ja kogu muu liiklus blokeeritakse.'
          },
          baseline: {
            apply: 'Lülitu režiimile Baas',
            confirmTitle: 'Kas lülituda režiimile Baas?',
            confirmDesc:
              'Tulemüür jääb sisse lülitatuks, kuid igaüks, kes seadmeni võrgu kaudu jõuab, saab selle teenustega ühenduse luua.'
          },
          publicHttps: {
            title: 'Avalik veebipääs',
            desc: 'Lubab igaühel internetis veebiliidesele HTTPS kaudu juurde pääseda',
            tip: 'Lülitage kaheastmeline autentimine sisse asukohas Kasutaja > Profiil, et saada tugevamat kaitset volitamata juurdepääsu vastu',
            confirmTitle: 'Kas avada veebiliides internetti?',
            confirmDesc: 'Siis pääseb igaüks internetis sisselogimislehele. Hoidke kaheastmeline sisselogimine sisse lülitatud.',
            confirmOk: 'Luba avalik juurdepääs',
            alreadyOpen: 'Režiimis Baseline juba sees',
            needsHttps: 'Lülitage esmalt HTTPS sisse'
          },
          rules: {
            title: 'Praegused reeglid',
            empty: 'Reegleid pole'
          }
        },
        saveChanges: 'Salvesta muudatused',
        unsaved: 'Salvestamata muudatused'
      },
      systemLog: {
        saveFailed: 'Logiseadete salvestamine nurjus',
        saved: 'Logiseaded salvestatud',
        invalidHost: 'Sisesta syslog-serveri host',
        logLoadFailed: 'Logide laadimine nurjus',
        save: 'Salvesta',
        test: 'Saada testlogi',
        testSent: 'Testlogi saadetud',
        testFailed: 'Testlogi saatmine nurjus',
        remote: {
          title: 'Kaugloogimine',
          forward: 'Süsteemilogi edastamine',
          description: 'Edasta süsteemiteated kaugserverisse',
          host: 'Server',
          hostDesc: 'Syslog-serveri hostinimi või IPv4-aadress',
          port: 'Port',
          protocol: 'Syslog-serveri UDP-port'
        },
        local: {
          title: 'Süsteemilogi puhver',
          description:
            'Praeguseid logisid hoitakse RAM-is asukohas {{path}}, et vältida SD-kaardi kirjutusi',
          priority: 'Miinimumprioriteet',
          priorityDesc: 'Minimaalne kiireloomulisus, et teade logitaks',
          buffer: 'Puhvri suurus',
          bufferDesc: 'Logi suurus, mille juures fail pööratakse',
          rotations: 'Rotatsioonid',
          rotationsDesc: 'Säilitatavate pööratud logifailide arv',
          compact: 'Kompaktne väljund',
          compactDesc: 'Jäta igalt realt välja hostinimi ja facility',
          stripTimestamps: 'Ajatemplite eemaldamine',
          stripTimestampsDesc: 'Eemalda saatja lisatud ajatemplid; syslog lisab omad'
        },
        kernel: {
          title: 'Kerneli logimine',
          enabled: 'Kerneli logi salvestamine',
          enabledDesc: 'Salvesta kerneli teated süsteemilogisse',
          consoleLevel: 'Konsooli tase',
          consoleLevelDesc: 'Minimaalne kiireloomulisus, et kerneli teade konsooli trükitaks'
        },
        viewer: {
          title: 'Süsteemilogi',
          refresh: 'Värskenda',
          empty: 'Logikirjeid pole',
          truncated: 'Kuvatakse ainult uusimad logiandmed',
          linesUnit: 'rida'
        },
        level: {
          '1': '1 - Häire',
          '2': '2 - Kriitiline',
          '3': '3 - Viga',
          '4': '4 - Hoiatus',
          '5': '5 - Märkus',
          '6': '6 - Info',
          '7': '7 - Silumine',
          '8': '8 - Kõik'
        }
      },
      users: {
        title: 'Kontod',
        existing: 'Olemasolevad kontod',
        newTitle: 'Uus konto',
        newHint: 'Loo uus kasutaja. Vaatajad saavad ekraani vaadata. Operaatorid saavad lisaks sihtarvutit juhtida. Administraatorid saavad lisaks muuta seadme sätteid ja hallata kontosid.',
        roles: {
          viewer: 'Vaataja',
          operator: 'Operaator',
          admin: 'Administraator'
        },
        you: 'See oled sina',
        add: 'Lisa konto',
        added: 'Konto lisatud',
        roleChanged: 'Roll muudetud. Konto peab uuesti sisse logima.',
        reset: 'Lähtesta parool',
        resetTitle: 'Lähtesta kasutaja {{username}} parool',
        resetHelp: 'Konto logitakse välja ja see kasutab nüüdsest uut parooli.',
        yourPassword: 'Sinu parool',
        wrongPassword: 'Sinu parool on vale',
        resetDone: 'Parool muudetud',
        deleteTitle: 'Kas kustutada {{username}}?',
        deleted: 'Konto kustutatud'
      },
      user: {
        title: 'Kasutaja'
      },
      networking: {
        title: 'Võrk'
      },
      wireguard: {
        title: 'WireGuard',
        tunnel: 'Krüpteeritud tunnel',
        device: 'See seade',
        description: 'Pääse sellele KVM-ile ligi WireGuardi tunneli kaudu',
        unavailable: 'WireGuard ei ole sellesse seadmesse installitud',
        blocked: 'Tulemüüri režiim Paranoiline blokeerib WireGuardi',
        needsKey: 'WireGuard vajab privaatvõtit. Määra või loo see esmalt.',
        saved: 'WireGuardi seaded salvestatud',
        save: 'Salvesta muudatused',
        unsaved: 'Salvestamata muudatused',
        invalid: 'Esiletõstetud väljad vajavad kontrolli',
        invalidAddress: 'Sisesta aadress koos maskiga, näiteks 10.0.0.1/24',
        invalidKey: 'Sisesta 44-märgiline WireGuardi võti',
        invalidEndpoint: 'Sisesta hostinimi või IP-aadress',
        invalidPort: 'Sisesta port vahemikus 1 kuni 65535',
        invalidRanges: 'Kasuta IPv4 vahemikke nagu 10.0.0.0/24, mitte 0.0.0.0/0',
        status: {
          connected: 'Ühendatud',
          waiting: 'Ootan peeri',
          stopped: 'Peatatud',
          handshake: 'Viimane handshake {{time}}'
        },
        privateKey: {
          title: 'Privaatvõti',
          description: 'Jääb sellesse seadmesse ja seda ei näidata enam kunagi',
          set: 'Määratud',
          notSet: 'Määramata',
          setBtn: 'Määra',
          generate: 'Loo',
          modalTitle: 'Määra privaatvõti',
          modalDescription: 'Võti salvestatakse sellesse seadmesse ja seda ei näidata enam kunagi',
          placeholder: 'Kleebi privaatvõti',
          generateConfirmTitle: 'Kas luua uus privaatvõti?',
          generateConfirmDesc:
            'Praegune võti lakkab töötamast. Lisa pärast uus avalik võti peerile.',
          removeConfirmTitle: 'Kas eemaldada privaatvõti?',
          removeConfirmDesc: 'WireGuard lülitatakse välja ja jääb välja, kuni määratakse uus võti.'
        },
        publicKey: {
          title: 'Avalik võti',
          description: 'Lisa see peeri seadistusse'
        },
        address: {
          title: 'Aadress',
          description: 'KVM-i aadress tunnelis ja selle mask'
        },
        peer: {
          title: 'Peer',
          publicKey: 'Avalik võti',
          publicKeyDescription: 'Kaugpeeri avalik võti',
          server: 'Server',
          serverDescription: 'Peeri hostinimi või IP-aadress',
          port: 'Port',
          portDescription: 'Peeri UDP-port, tavaliselt 51820',
          allowedIps: 'Lubatud IP-d',
          allowedIpsDescription: 'Peeri aadress või vahemik tunnelis, näiteks 10.0.0.0/24',
          keepalive: 'Keepalive',
          keepaliveDescription: 'Sekundid keepalive-pakettide vahel, vajalik ruuteri taga'
        }
      },
      tailscale: {
        title: 'Tailscale',
        enableDesc: "Pääse sellele KVM-ile ligi Tailscale'i võrgu kaudu",
        service: 'Teenus',
        performance: 'Jõudlus',
        memory: {
          title: 'Mälu optimeerimine',
          tip: "Vähendab Tailscale'i mälukasutust, muudatuse jõustumiseks taaskäivita Tailscale"
        },
        swap: {
          title: 'Swap-fail',
          tip: 'Kui probleemid jätkuvad pärast mälu optimeerimise lubamist, proovi lubada swap-fail',
          sizeTip:
            'See määrab faili suuruseks 128 MB; seda saab muuta menüüs Süsteem > Jõudlus'
        },
        restartTitle: 'Teenuse taaskäivitus',
        restartDesc: 'Rakendab muudetud seaded või ühendab uuesti, kui Tailscale on kinni jäänud',
        restartBtn: 'Taaskäivita',
        restart: 'Kas taaskäivitada Tailscale?',
        bootTitle: 'Teenuse automaatne käivitus',
        stop: 'Kas peatada Tailscale?',
        bootDesc: "Käivitab Tailscale'i kohe ja iga kord, kui seade käivitub, väljalülitamine peatab selle",
        stopConfirm:
          "Teenus peatatakse ega käivitu automaatselt. Seda KVM-i ei saa enam Tailscale'i võrgu kaudu kätte.",
        startTimeout: 'Tailscale käivitub liiga kaua, kontrolli hetke pärast uuesti',
        notInstall: 'Tailscale pole paigaldatud',
        install: 'Paigalda',
        installing: 'Paigaldamine',
        failed: 'Paigaldamine nurjus',
        retry: 'Värskenda ja proovi uuesti või paigalda käsitsi.',
        download: 'Laadi alla',
        package: 'paigalduspakett',
        unzip: 'ja paki see lahti',
        upTailscale: 'Laadi tailscale seadme kausta /usr/bin/',
        upTailscaled: 'Laadi tailscaled seadme kausta /usr/sbin/',
        refresh: 'Värskenda praegust lehte',
        notRunning: 'Tailscale ei tööta. Käivitamiseks lülita sisse "Teenuse automaatne käivitus".',
        notLogin: "Seade pole veel seotud. Logi sisse, et see oma Tailscale'i kontoga siduda.",
        urlPeriod: 'See URL kehtib 10 minutit',
        loginAt: 'Logi sisse aadressil',
        login: 'Logi sisse',
        loginSuccess: 'Sisselogimine õnnestus',
        deviceName: 'Seadme nimi',
        deviceIP: 'Seadme IP',
        account: 'Konto',
        logout: 'Logi välja',
        logoutDesc: "Logida Tailscale'ist välja?",
        uninstall: 'Eemalda',
        uninstallDesc: 'Eemaldada Tailscale?',
        okBtn: 'Jah',
        cancelBtn: 'Ei'
      },
      update: {
        title: 'Uuendused',
        currentVersion: 'Praegune versioon',
        latestVersion: 'Uusim versioon',
        queryFailed: 'Versiooni hankimine nurjus',
        updateFailed: 'Uuendamine nurjus',
        paranoidBlocked: 'Tulemüüri režiim Paranoiline blokeerib online-uuendused',
        paranoidBlockedDesc:
          'GitHubi kontrollid ja allalaadimised vajavad väljaminevat võrguühendust. Offline-üleslaadimine ja juba ettevalmistatud paigaldused jäävad kättesaadavaks.',
        available: 'Uuendus on saadaval, vajuta Uuenda, et see kohe rakendada',
        applicationUpdateTitle: 'Rakenduse värskendus',
        systemUpdateTitle: 'Süsteemiuuendus',
        applicationWaitTitle: 'Rakenduse värskenduse paigaldamine',
        applicationWaitInstalling: 'Versiooni {{version}} paigaldamine',
        applicationWaitRestarting:
          'Rakendus taaskäivitub. See leht laaditakse uuesti, kui rakendus on tagasi.',
        applicationWaitDesc: 'Ära sulge seda lehte.',
        confirm: 'Uuenda',
        badge: {
          checking: 'Kontrollimine',
          latest: 'Ajakohane',
          available: 'Uuendus saadaval',
          failed: 'Kontroll ebaõnnestus',
          local: 'Kohalik pakett'
        },
        application: {
          title: 'Rakendus'
        },
        system: {
          queryFailed: 'Süsteemi versiooni hankimine nurjus',
          appUpdateRequired:
            'Enne selle süsteemiuuenduse paigaldamist uuenda rakendus versioonile {{version}}',
          requiredAppVersion: 'Nõutav rakenduse versioon',
          requiresApp: 'Nõuab rakenduse versiooni {{version}} või uuemat',
          downloadFailed: 'Allalaadimine või verifitseerimine nurjus',
          available: 'Süsteemiuuendus on saadaval, vajuta Laadi alla, et see ette valmistada',
          downloading: 'Süsteemiuuenduse allalaadimine ja verifitseerimine...',
          download: 'Laadi alla',
          installing: 'Ettevalmistatud süsteemiuuenduse paigaldamine...',
          install: 'Paigalda',
          installFailed: 'Paigaldamine nurjus',
          installConfirmTitle: 'Kas paigaldada süsteemiuuendus?',
          installConfirmDesc:
            'Süsteemifailid asendatakse kontrollitud paketiga. Vajalik on taaskäivitus.',
          rawInstallConfirmDesc:
            'Süsteem kirjutatakse SD-kaardile ja seade käivitub uuesti. See võtab mitu minutit, seega hoia toide ühendatud.',
          rawInstallWarning:
            'Automaatset tagasivõtmist pole. Kui käivitus ebaõnnestub, kirjuta SD-kaart uuesti.',
          rawWaitTitle: 'Süsteemivärskenduse paigaldamine',
          rawWaitWriting: 'Uut süsteemi kirjutatakse SD-kaardile',
          rawWaitRestarting: 'Seade taaskäivitub. See leht laaditakse uuesti, kui seade on tagasi.',
          rawWaitDesc:
            'See võtab umbes kolm minutit. Hoia toide ühendatud ja ära sulge seda lehte.',
          rawWaitSlow:
            'See võtab oodatust kauem aega. Oota veel mõni minut, enne kui toite katkestad.',
          rebootRequired: 'Selle süsteemiseisundi aktiveerimiseks on vaja taaskäivitust.',
          rollingBack: 'Süsteemiuuenduse tagasipööramine...',
          rollback: 'Rollback',
          rollbackDone: 'Rollback ettevalmistatud',
          rollbackFailed: 'Rollback nurjus',
          rollbackConfirmTitle: 'Kas pöörata süsteemiuuendus tagasi?',
          rollbackConfirmDesc:
            'Süsteemifailid taastatakse viimasest varukoopiast. Vajalik on taaskäivitus.',
          stagedDesc:
            'Süsteemiuuendus on alla laaditud ja kontrollitud, nüüd saab selle paigaldada',
          refresh: 'Värskenda',
          releaseNotes: 'Väljalaskemärkmed',
          systemVersion: 'Süsteemi versioon',
          kernel: 'Kerneli versioon',
          stagedVersion: 'Ettevalmistatud versioon',
          archive: 'Arhiiv',
          requiredFree: 'Vajalik vaba ruum',
          fileCount: 'Failid',
          rawImages: 'Raw image failid',
          progress: 'Edenemine',
          progressMessage: 'Edenemisteade',
          pendingVersion: 'Ootel versioon',
          bootHealth: 'Booti tervis',
          healthy: 'Korras',
          unhealthy: 'Vajab tähelepanu',
          rollbackBackup: 'Rollback varukoopia'
        },
        offline: {
          title: 'Rakenduse pakett',
          desc: 'Paigalda rakenduse pakett sellest arvutist. Seejärel server taaskäivitub.',
          installTitle: 'Kas paigaldada rakenduse uuendus?',
          installDesc: 'Rakendus asendatakse ja server taaskäivitub. Pead uuesti sisse logima.'
        },
        local: {
          title: 'Süsteemipakett',
          desc: 'Paigalda süsteemipakett sellest arvutist. Üks fail sisaldab arhiivi ja selle allkirjastatud metaandmeid.',
          choose: 'Laadi üles',
          invalidFile: 'Vali pakett, mille laiend on .tar või .tar.gz.',
          diskTitle: 'Kas lülitada virtuaalne ketas välja?',
          diskWarn:
            'Pakett salvestatakse kataloogi /data, mis on kirjutuskaitstud, kui virtuaalne ketas on sees. Väljalülitamisel ei pääse arvuti enam kataloogile /data ligi.',
          uploading: 'Üleslaadimine',
          verifying: 'Paketi kontrollimine ja ettevalmistamine',
          keyTitle: 'Avalik võti',
          keyDesc: 'PEM-vormingus avalik võti, millega tohib allkirjastada ise ehitatud pakette',
          keyNone: 'Võtit pole määratud',
          keySet: 'Määra võti',
          signer: 'Allkirjastaja',
          signerLocal: 'Kohalik võti',
          section: 'Kohalikud uuendused',
          keyRequired: 'Vajalik kohalik võti'
        }
      },
      account: {
        title: 'Profiil',
        webAccount: 'Veebikonto nimi',
        password: 'Parool',
        passwordDesc: 'Muuda parooli, millega veebiliidesesse sisse logitakse',
        updateBtn: 'Muuda',
        logoutBtn: 'Logi välja',
        logoutDesc: 'Logida välja?',
        okBtn: 'Jah',
        cancelBtn: 'Ei',
        session: {
          title: 'Seanss'
        },
        logoutOnClose: {
          title: 'Väljalogimine brauseri sulgemisel',
          description: 'Lõpeta seanss brauseri sulgemisel, selle asemel et seda avatuna hoida'
        },
        totp: {
          title: 'Kaheastmeline autentimine',
          authenticator: 'Autentimisrakendus',
          description: 'Nõua lisaks paroolile autentimisrakenduse ajapõhist koodi',
          required: 'Nõutud eeskirjaga',
          disable: 'Lülita välja',
          enableTitle: 'Seadista kaheastmeline autentimine',
          enableDescription:
            'Jätkamiseks kinnita oma parool. Seda nõutakse teise astme iga muutmise puhul.',
          continue: 'Jätka',
          disableTitle: 'Kas lülitada kaheastmeline autentimine välja?',
          disableDescription:
            'Seda kontot kaitseb edaspidi ainult parool. Jätkamiseks kinnita oma parooliga.',
          disableFailed: 'Kaheastmelist autentimist ei õnnestunud välja lülitada',
          passwordPlaceholder: 'Praegune parool',
          enrollFailed: 'Seadistamist ei õnnestunud alustada',
          invalidCode: 'See kood ei sobi. Proovi järgmist.',
          scan: 'Skaneeri see QR-kood oma autentimisrakendusega',
          manualEntry: 'Või sisesta see võti käsitsi:',
          codePlaceholder: 'Kinnitamiseks sisesta 6-kohaline kood',
          confirm: 'Kinnita',
          backupTitle: 'Salvesta oma varukoodid kohe',
          backupDescription:
            'Iga kood töötab ainult ühe korra ja seda ei kuvata uuesti. Need on ainus võimalus sisse pääseda, kui kaotad oma autentimisrakenduse, ja need töötavad ka siis, kui seadme kell pole sünkroonitud.',
          copy: 'Kopeeri',
          copied: 'Varukoodid kopeeritud',
          savedThem: 'Olen need salvestanud',
          remaining: 'Varukoode on alles: {{remaining}}',
          clockUnsynced:
            'Seadme kell pole veel sünkroonitud. Enne seadistamist sünkrooni aeg menüüs Süsteem > Aeg.',
          noBackupCodes: 'Varukoode ei ole alles. Uue komplekti väljastamiseks vali Loo.',
          regenerate: 'Uued varukoodid',
          regenerateOff: 'Saadaval, kui autentimisrakendus on sisse lülitatud',
          generate: 'Loo',
          regenerateTitle: 'Kas väljastada uued varukoodid?',
          regenerateDescription:
            'Sinu praegused varukoodid lakkavad töötamast. Jätkamiseks kinnita oma parooliga.',
          regenerateFailed: 'Uusi varukoode ei õnnestunud väljastada',
          download: 'Laadi alla',
          copyFailed: 'Kopeerimine ebaõnnestus. Vali koodid ja kopeeri need käsitsi.',
          requireTitle: 'Kohustuslik teine faktor',
          requireDescription:
            'Konto, millel pole kaheastmelist autentimist, peab selle enne seadme kasutamist seadistama',
          requireFailed: 'Nõuet ei õnnestunud muuta',
          requireOff: 'Lülita esmalt sisse autentimisrakendus',
          requiredTitle: 'Kaheastmeline autentimine on nõutav',
          requiredDescription:
            'See seade nõuab teist autentimisastet, aga sellel kontol see veel puudub. Seadista see nüüd, et jätkata.'
        }
      }
    },
    picoclaw: {
      title: 'PicoClaw assistent',
      empty: 'Alustamiseks kirjelda ülesannet',
      inputPlaceholder: 'Kirjelda, mida PicoClaw peaks tegema',
      newConversation: 'Uus vestlus',
      processing: 'Töötlemine...',
      agent: {
        defaultTitle: 'Üldassistent',
        defaultDescription: 'Üldvestlus, otsing ja tööruumi abi',
        kvmTitle: 'Kaugjuhtimine',
        kvmDescription: 'Juhi kaugmasinat seadme kaudu',
        switched: 'Agendi roll vahetatud',
        switchFailed: 'Agendi rolli vahetamine nurjus'
      },
      send: 'Saada',
      cancel: 'Tühista',
      status: {
        connecting: 'Ühendamine gatewayga...',
        connected: 'PicoClaw seanss ühendatud',
        disconnected: 'PicoClaw seanss suletud',
        stopped: 'Peatamistaotlus saadetud',
        runtimeStarted: 'PicoClaw runtime käivitatud',
        runtimeStartFailed: 'PicoClaw runtime käivitamine nurjus',
        runtimeStopped: 'PicoClaw runtime peatatud',
        runtimeStopFailed: 'PicoClaw runtime peatamine nurjus'
      },
      connection: {
        runtime: {
          checking: 'Kontrollimine',
          ready: 'Runtime valmis',
          stopped: 'Runtime peatatud',
          unavailable: 'Runtime pole saadaval',
          configError: 'Konfiguratsiooni viga'
        },
        transport: {
          connecting: 'Ühendamine',
          connected: 'Ühendatud'
        },
        run: {
          idle: 'Jõude',
          busy: 'Hõivatud'
        }
      },
      error: {
        lockHeld: 'PicoClaw on kasutusel teises aknas',
        takenOver: "Teine aken võttis PicoClaw'i üle",
        authFailed: 'PicoClaw keeldus ühendusest',
        upstreamClosed: "Ühendus PicoClaw'iga katkes"
      },
      tool: {
        screenshot: 'Teen ekraanipildi',
        loadImage: 'Vaatan ekraanipilti',
        actions: 'Juhin hosti',
        generic: 'Kasutan: {{name}}',
        type: 'Kirjutan {{text}}',
        hotkey: 'Vajutan {{keys}}',
        click: 'Klõpsan',
        doubleClick: 'Topeltklõpsan',
        move: 'Liigutan hiirt',
        drag: 'Lohistan',
        scroll: 'Kerin',
        wait: 'Ootan'
      },
      message: {
        toolAction: 'Toiming',
        observation: 'Vaatlus',
        screenshot: 'Kuvatõmmis'
      },
      overlay: {
        locked: 'PicoClaw juhib seadet. Käsitsi sisend on pausil.'
      },
      install: {
        install: 'Paigalda PicoClaw',
        installing: 'PicoClaw paigaldamine',
        success: 'PicoClaw paigaldatud edukalt',
        failed: 'PicoClaw paigaldamine nurjus',
        uninstalled: 'PicoClaw edukalt eemaldatud',
        uninstallFailed: 'Eemaldamine nurjus',
        requiredTitle: 'PicoClaw pole paigaldatud',
        requiredDescription: 'Paigalda PicoClaw enne PicoClaw runtime käivitamist.',
        progressDescription: 'PicoClaw laaditakse alla ja paigaldatakse.',
        stages: {
          preparing: 'Ettevalmistamine',
          downloading: 'Allalaadimine',
          extracting: 'Lahtipakkimine',
          verifying: 'Verifitseerimine',
          installing: 'Paigaldamine',
          installed: 'Paigaldatud',
          install_timeout: 'Aegus',
          install_failed: 'Nurjus'
        }
      },
      model: {
        requiredTitle: 'Mudeli konfiguratsioon on nõutav',
        requiredDescription: 'Seadista PicoClaw mudel enne PicoClaw vestluse kasutamist.',
        docsTitle: 'Konfiguratsiooni juhend',
        docsDesc: 'Toetatud mudelid ja protokollid',
        menuLabel: 'Seadista mudel',
        modelIdentifier: 'Mudeli identifikaator',
        modelIdentifierPlaceholder: 'openai/gpt-5.4',
        apiBase: 'API baas-URL',
        apiBasePlaceholder: 'https://api.example.com/v1',
        apiKey: 'API võti',
        apiKeyPlaceholder: 'Sisesta mudeli API võti',
        apiKeyKeepPlaceholder: 'Jäta tühjaks, et praegune võti säiliks',
        save: 'Salvesta',
        saving: 'Salvestamine',
        saved: 'Mudeli konfiguratsioon salvestatud',
        saveFailed: 'Mudeli konfiguratsiooni salvestamine nurjus',
        invalid: 'Mudeli identifikaator, API baas-URL ja API võti on nõutavad'
      },
      uninstall: {
        confirmTitle: 'Eemalda PicoClaw',
        confirmQuestion: 'Kas eemaldada PicoClaw?',
        confirmContent: 'See kustutab programmi ja kõik selle sätted.',
        confirmOk: 'Eemalda'
      },
      history: {
        title: 'Ajalugu',
        loading: 'Seansside laadimine...',
        emptyTitle: 'Ajalugu veel puudub',
        emptyDescription: 'Varasemad PicoClaw seansid ilmuvad siia.',
        loadFailed: 'Seansiajaloo laadimine nurjus',
        deleteFailed: 'Seansi kustutamine nurjus',
        deleteConfirmTitle: 'Kas kustutada seanss?',
        deleteConfirmContent: 'Kustutada "{{title}}"?',
        deleteConfirmOk: 'Kustuta',
        messageCount_one: '{{count}} sõnum',
        messageCount_other: '{{count}} sõnumit'
      },
      config: {
        startRuntime: 'Käivita PicoClaw',
        stopRuntime: 'Peata PicoClaw',
        stopConfirm: 'Kas peatada PicoClaw?'
      },
      start: {
        title: 'Käivita PicoClaw',
        description: 'PicoClaw assistendi kasutamiseks käivita runtime.'
      }
    },
    error: {
      title: 'Tekkis probleem',
      refresh: 'Värskenda'
    },
    fullscreen: {
      toggle: 'Lülita täisekraan'
    },
    menu: {
      collapse: 'Ahenda menüü',
      viewOnly: 'Ainult vaatamine'
    }
  }
};

export default et;
