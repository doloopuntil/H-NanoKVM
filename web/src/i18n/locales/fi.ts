const fi = {
  translation: {
    common: {
      confirm: 'Vahvista',
      cancel: 'Peruuta',
      close: 'Sulje',
      help: 'Ohje',
      save: 'Tallenna',
      discard: 'Hylkää',
      delete: 'Poista',
      remove: 'Poista',
      actionFailed: 'Toiminto epäonnistui',
      loading: 'Ladataan asetuksia laitteelta...',
      loadFailed: 'Asetuksia ei voitu ladata laitteelta',
      retry: 'Yritä uudelleen'
    },
    head: {
      desktop: 'Etätyöpöytä',
      login: 'Kirjautuminen',
      firstSetup: 'Ensiasetus',
      terminal: 'Pääte',
      wifi: 'Wi-Fi'
    },
    auth: {
      login: 'Kirjautuminen',
      placeholderUsername: 'Käyttäjätunnus',
      placeholderPassword: 'Salasana',
      placeholderPassword2: 'Toista salasana',
      noEmptyUsername: 'Käyttäjätunnus vaaditaan',
      noEmptyPassword: 'Salasana vaaditaan',
      invalidUser: 'Virheellinen käyttäjätunnus tai salasana',
      locked: 'Liian monta kirjautumisyritystä, yritä myöhemmin uudelleen',
      globalLocked: 'Järjestelmä on suojattu, yritä myöhemmin uudelleen',
      error: 'Odottamaton virhe',
      changePassword: 'Vaihda salasana',
      changePasswordDesc: 'Vaihda salasana laitteen turvallisuuden vuoksi',
      differentPassword: 'Salasanat eivät täsmää',
      illegalUsername: 'Käyttäjätunnuksessa on kiellettyjä merkkejä',
      illegalPassword:
        'Salasanan on oltava vähintään 8 merkkiä eikä se saa sisältää lainausmerkkejä tai kauttaviivoja',
      ok: 'OK',
      cancel: 'Peruuta',
      loginButtonText: 'Kirjaudu',
      setupTitle: 'Luo ylläpitäjätili',
      setupDescription:
        'Tällä laitteella ei ole vielä verkkotiliä. Luo ensimmäinen ylläpitäjätili jatkaaksesi.',
      setupRecovery: 'Jos tämä salasana katoaa, palautus vaatii SD-kortin kirjoittamisen uudelleen',
      setupButtonText: 'Luo tili',
      tips: {
        noPasswordReset:
          'Salasanoja ei voi nollata tässä järjestelmässä, ei edes BOOT-painikkeella. Jos hukkaat salasanasi, kirjoita SD-kortti uudelleen ja luo uusi tili.',
        change: 'Tämä muuttaa verkkokirjautumisen salasanan ja root-salasanan SSH-kirjautumiseen'
      },
      placeholderCurrentPassword: 'Nykyinen salasana',
      placeholderNewPassword: 'Uusi salasana',
      wrongCurrentPassword: 'Nykyinen salasana on väärä',
      totp: {
        title: 'Kaksivaiheinen tunnistautuminen',
        prompt: 'Anna todennussovelluksen 6-numeroinen koodi',
        backupPrompt: 'Anna yksi varakoodeistasi',
        noEmptyCode: 'Anna koodi',
        placeholderCode: '6-numeroinen koodi',
        placeholderBackup: 'Varakoodi',
        verifyButtonText: 'Vahvista',
        useBackupCode: 'Käytä varakoodia',
        useAuthenticator: 'Käytä todennussovelluksen koodia',
        cancel: 'Takaisin',
        invalidCode: 'Koodi ei kelpaa. Yritä uudelleen.'
      }
    },
    wifi: {
      title: 'Wi-Fi',
      description: 'Määritä laitteen Wi-Fi',
      success: 'Tarkista verkon tila laitteen luona',
      failed: 'Toiminto epäonnistui, yritä uudelleen',
      invalidMode:
        'Nykyinen tila ei tue verkon määritystä. Mene laitteen luo ja ota Wi-Fi-määritystila käyttöön.',
      confirmBtn: 'OK',
      finishBtn: 'Valmis',
      ap: {
        authTitle: 'Todennus vaaditaan',
        authDescription: 'Jatka syöttämällä AP-salasana',
        authFailed: 'Virheellinen AP-salasana',
        passPlaceholder: 'AP-salasana',
        verifyBtn: 'Vahvista'
      }
    },
    screen: {
      scale: 'Skaalaus',
      size: 'Koko',
      sizeFill: 'Täytä ikkuna',
      sizeNative: 'Alkuperäinen koko',
      title: 'Näyttö',
      video: 'Videotila',
      videoDirectTips:
        'Ota HTTPS käyttöön kohdassa "Asetukset > Verkko > Palvelut" käyttääksesi tätä tilaa',
      videoWebrtcBlockedByFirewall:
        'H.264 WebRTC on poistettu käytöstä palomuuritiloissa Rajoitettu ja Paranoidi',
      transferRunningTitle: 'Vaihdetaanko videotilaa?',
      transferRunningDesc:
        'Videotilan vaihtaminen lataa sivun uudelleen, mikä keskeyttää käynnissä olevan levykuvan lähetyksen tai latauksen.',
      transferRunningOk: 'Vaihda tila',
      resolution: 'Tarkkuus',
      auto: 'Automaattinen',
      autoTips:
        'Tietyillä tarkkuuksilla voi esiintyä kuvan repeilyä tai hiiren siirtymää, joten muuta etäkoneen tarkkuutta tai poista automaattitila käytöstä',
      fps: 'FPS',
      customizeFps: 'Mukauta',
      quality: 'Laatu',
      qualityLossless: 'Häviötön',
      qualityHigh: 'Korkea',
      qualityMedium: 'Keskitaso',
      qualityLow: 'Matala',
      frameDetect: 'Kehysmuutosten tunnistus',
      frameDetectTip:
        'Vertaa kehyksiä ja pysäyttää videon lähetyksen, kun etäkoneen näyttö ei muutu',
      resetHdmi: 'Nollaa HDMI',
      connectionFailed: {
        title: 'Videoyhteys epäonnistui',
        description: 'Tarkista verkkoyhteys tai vaihda videotilaa'
      },
      captureStatus: {
        hdmiError: 'HDMI-näytön virhe',
        unsupportedResolution: 'Nykyistä tarkkuutta ei tueta',
        retrieving: 'Haetaan näyttöä...',
        changingResolution: 'Vaihdetaan tarkkuutta...',
        updateFailed: 'Näyttöä ei voi päivittää juuri nyt',
        videoError: 'Videon näyttövirhe',
        noHdmi: 'HDMI-signaalia ei havaittu',
        unavailable: 'Näyttöä ei voi näyttää juuri nyt'
      }
    },
    keyboard: {
      title: 'Näppäimistö',
      paste: 'Liitä',
      tips: 'Vain tavalliset näppäimistön kirjaimet ja symbolit ovat tuettuja',
      placeholder: 'Liitettävä teksti',
      local: 'Mobiilinäppäimistö',
      virtual: 'Näyttönäppäimistö',
      readClipboard: 'Lue leikepöydältä',
      clipboardPermissionDenied:
        'Leikepöydän käyttöoikeus evätty, salli leikepöydän käyttö selaimessa',
      clipboardReadError: 'Leikepöydän lukeminen epäonnistui',
      dropdownEnglish: 'Englanti',
      dropdownGerman: 'Saksa',
      dropdownFrench: 'Ranska',
      dropdownRussian: 'Venäjä',
      dropdownKorean: 'Korea',
      dropdownJapanese: 'Japani',
      dropdownSpanish: 'Espanja',
      dropdownItalian: 'Italia',
      localInput: 'Mobiilinäppäimistön syöte',
      shortcut: {
        title: 'Pikanäppäimet',
        custom: 'Mukautettu',
        capture: 'Tallenna pikanäppäin napsauttamalla tästä',
        clear: 'Tyhjennä',
        save: 'Tallenna',
        captureTips:
          'Järjestelmätason näppäinten, kuten Windows-näppäimen, tallennus vaatii koko näytön luvan',
        enterFullScreen: 'Vaihda koko näytön tilaa',
        removeConfirm: 'Poistetaanko tämä pikanäppäin?'
      },
      leaderKey: {
        title: 'Leader-näppäin',
        desc:
          'Ohita selaimen rajoitukset ja lähetä järjestelmän pikanäppäimet suoraan etäkoneelle.',
        simultaneous: {
          title: 'Samanaikainen tila',
          desc1: 'Pidä Leader-näppäintä painettuna ja paina sitten pikanäppäintä.',
          desc2:
            'Helppokäyttöinen, mutta voi olla ristiriidassa järjestelmän pikanäppäinten kanssa.'
        },
        sequential: {
          title: 'Peräkkäinen tila',
          desc1:
            'Paina Leader-näppäintä → paina pikanäppäimet järjestyksessä → paina Leader-näppäintä uudelleen.',
          desc2: 'Vaatii enemmän vaiheita, mutta välttää järjestelmäristiriidat kokonaan.'
        },
        tip: 'Määrityksen jälkeen tämä näppäin toimii vain pikanäppäimen käynnistimenä',
        placeholder: 'Paina Leader-näppäintä',
        shiftRight: 'Oikea Shift',
        ctrlRight: 'Oikea Ctrl',
        metaRight: 'Oikea Win',
        metaRightMac: 'Oikea Cmd',
        recorder: {
          rec: 'REC',
          activate: 'Aktivoi näppäimet',
          input: 'Paina pikanäppäintä'
        }
      }
    },
    mouse: {
      title: 'Hiiri',
      cursor: 'Kohdistimen tyyli',
      default: 'Oletuskohdistin',
      cell: 'Solukohdistin',
      text: 'Tekstikohdistin',
      grab: 'Tarttumiskohdistin',
      hide: 'Piilota kohdistin',
      mode: 'Hiiritila',
      absolute: 'Absoluuttinen tila',
      relative: 'Suhteellinen tila',
      direction: 'Rullan suunta',
      scrollUp: 'Vieritä ylös',
      scrollDown: 'Vieritä alas',
      speed: 'Rullan nopeus',
      sensitivity: 'Osoittimen nopeus',
      sensitivityDesc:
        'Työpöydän suhteellista tilaa varten: pienemmät arvot vähentävät isännän hiirikiihdytyksestä johtuvaa ajelehtimista',
      fast: 'Nopea',
      slow: 'Hidas',
      mobile: {
        touchSync: 'TouchSync',
        touchSyncDesc:
          'Liiku missä tahansa KVM-alueella; etäkursori säilyttää sijaintinsa kosketusten välillä ja pysyy synkronoituna absoluuttisen HID:n kanssa'
      },
      requestPointer:
        'Suhteellinen tila on käytössä, napsauta työpöytää saadaksesi hiiriosoittimen',
      resetHid: 'Nollaa HID',
      hidOnly: {
        title: 'HID-Only-tila',
        enableDesc:
          'Virtuaalilevy ja virtuaaliverkko poistetaan käytöstä, ja levykuvien liittäminen estetään. Laite käynnistyy uudelleen tilan käyttöönottoa varten.',
        disableDesc: 'Laite käynnistyy uudelleen tilan käyttöönottoa varten.',
        enable: 'Ota HID-Only-tila käyttöön',
        enableConfirmTitle: 'Otetaanko HID-Only-tila käyttöön?',
        disable: 'Poista HID-Only-tila käytöstä',
        disableConfirmTitle: 'Poistetaanko HID-Only-tila käytöstä?'
      }
    },
    image: {
      title: 'Levykuvat',
      loading: 'Ladataan...',
      empty: 'Mitään ei löytynyt',
      mountMode: 'Liitä tyyppinä',
      mount: 'Liitä',
      orDownload: 'Tai lataa linkistä',
      keepRunning:
        'Voit sulkea tämän ikkunan. Siirto jatkuu, ja sen eteneminen näkyy levykuvaluettelossa.',
      massStorage: 'Massamuisti',
      cdRom: 'CD-ROM',
      mountFailed: 'Liittäminen epäonnistui',
      mountDesc:
        'Joissakin järjestelmissä virtuaalilevy on poistettava etäkoneesta ennen levykuvan liittämistä',
      diskOnWarn:
        'Levykuvan liittäminen sammuttaa virtuaalilevyn, joten tietokone ei enää pääse hakemistoon /data.',
      diskOffWarn:
        'Virtuaalilevy on pois päältä, joten levykuvan liittäminen kytkee sen päälle. Tietokone tunnistaa USB-laitteensa uudelleen.',
      unmountFailed: 'Irrottaminen epäonnistui',
      unmountDesc:
        'Joissakin järjestelmissä levykuva on poistettava etäkoneesta käsin ennen irrottamista',
      forceEject: 'Pakota poisto',
      forceEjectConfirmTitle: 'Pakotetaanko levykuvan poisto?',
      forceEjectConfirm:
        'Etäkone on lukinnut optisen aseman. Pakotettu poisto katkaisee virtuaalisen USB-laitteen yhteyden hetkeksi, joten näppäimistö ja hiiri voivat irrota lyhyesti.',
      usbReconnect: 'Yhdistä USB uudelleen',
      usbReconnectConfirmTitle: 'Yhdistetäänkö USB uudelleen?',
      usbReconnectConfirm:
        'Käytä tätä vain, jos etäkone ei huomannut median vaihtumista. Näppäimistö ja hiiri voivat irrota hetkeksi.',
      usbReconnectSuccess: 'USB yhdistetty uudelleen',
      usbReconnectFailed: 'USB-uudelleenyhdistys epäonnistui',
      addImage: 'Lisää levykuva',
      fromUrl: 'URL-osoitteesta',
      fromFile: 'Tiedostosta',
      turnOff: 'Sammuta',
      deleteDiskShared: 'Levykuvia ei voi poistaa, kun virtuaalilevy on päällä.',
      eject: 'Poista',
      download: 'Lataa',
      upload: 'Lataa',
      mountTitle: 'Liitä levykuva',
      mountConfirmTitle: 'Liitetäänkö levykuva?',
      deleteTitle: 'Poista levykuva',
      deleteConfirm: 'Poistetaanko tämä levykuva?',
      tips: {
        title: 'Latausohje',
        webNote:
          'Virtuaalilevyn on oltava pois päältä. Jos se on päällä, ikkuna tarjoaa sen sammuttamista.',
        web1:
          'Valitse Lisää levykuva ja pudota tiedosto ruutuun tai valitse tiedosto napsauttamalla ruutua.',
        web2:
          'Tai anna linkki, josta levykuva ladataan. ISO-etälatauksen on oltava päällä kohdassa Asetukset > Käyttäjä > Mieltymykset. SHA-256-tarkistussumma on valinnainen ja varmistaa latauksen.',
        web3: 'Valitse Lataa. Siirto jatkuu, vaikka suljet ikkunan.',
        usb1: 'Yhdistä laite tietokoneeseen USB:llä.',
        usb2: 'Varmista, että virtuaalilevy on liitetty kohdassa Asetukset > Laite > Virtuaalilevy.',
        usb3: 'Avaa virtuaalilevy tietokoneella ja kopioi levykuvatiedosto virtuaalilevyn juurihakemistoon.',
        scp1: 'Varmista, että laite ja tietokone ovat samassa lähiverkossa.',
        scp2: 'Avaa tietokoneella pääte ja lataa levykuvatiedosto laitteen /data-hakemistoon SCP-komennolla.',
        scp3: 'Esimerkki: scp levykuvan-polku root@laitteen-ip:/data',
        tfCard: 'SD-kortti',
        tf1: 'Tämä tapa toimii vain Linuxissa.',
        tf2: 'Ota SD-kortti laitteesta. FULL-versiossa pura ensin kotelo.',
        tf3: 'Aseta SD-kortti kortinlukijaan ja yhdistä se tietokoneeseen.',
        tf4: 'Kopioi levykuvatiedosto SD-kortin /data-hakemistoon.',
        tf5: 'Aseta SD-kortti laitteeseen.'
      }
    },
    script: {
      title: 'Skriptit',
      upload: 'Lataa',
      run: 'Suorita',
      runBackground: 'Suorita taustalla',
      runFailed: 'Suoritus epäonnistui',
      delDesc: 'Poistetaanko tämä tiedosto?',
      delete: 'Poista',
      close: 'Sulje',
      unlockDesc:
        'Skriptit suoritetaan laitteessa root-oikeuksin. Anna verkkotilin salasana korvataksesi tai suorittaaksesi skriptin.',
      unreviewedTitle: 'Suoritetaanko tarkistamaton skripti?',
      unreviewedDesc:
        'Tämä skripti on uusi tai se korvattiin viimeisen suorituskerran jälkeen. Sen on voinut ladata kuka tahansa, jolla on tämä istunto, joten katso se päätteessä ennen kuin suoritat sen root-oikeuksin.',
      terminalRequired:
        'Skriptit tarvitsevat pääsyn verkkopäätteeseen. Ota pääte ensin käyttöön asetuksista.'
    },
    terminal: {
      title: 'Pääte',
      device: 'Laitteen pääte',
      serial: 'Sarjaporttipääte',
      unlockTitle: 'Avaa terminaali',
      unlockDesc: 'Anna verkkotilin salasana käynnistääksesi terminaali-istunnon',
      unlock: 'Avaa',
      unlockFailed: 'Terminaalin avaaminen epäonnistui',
      invalidCredentials: 'Virheellinen käyttäjänimi tai salasana',
      locked: 'Liikaa yrityksiä, yritä myöhemmin uudelleen',
      sessionClosed: 'Terminaali-istunto suljettiin. Avaa uudelleen yhdistääksesi.',
      sessionError: 'Terminaaliyhteys epäonnistui. Avaa uudelleen yrittääksesi.',
      serialPort: 'Sarjaportti',
      serialPortPlaceholder: 'Esimerkiksi /dev/ttyS1',
      baudrate: 'Baudinopeus',
      parity: 'Pariteetti',
      parityNone: 'Ei mitään',
      parityEven: 'Parillinen',
      parityOdd: 'Pariton',
      flowControl: 'Vuonohjaus',
      flowControlNone: 'Ei mitään',
      flowControlSoft: 'Ohjelmistopohjainen',
      flowControlHard: 'Laitteistopohjainen',
      dataBits: 'Databitit',
      stopBits: 'Stop-bitit',
      open: 'Avaa pääte'
    },
    wol: {
      title: 'Wake-on-LAN',
      sent: 'Komento lähetetty',
      input: 'MAC-osoite',
      wake: 'Herätä',
      showAddress: 'Näytä osoite',
      showName: 'Näytä nimi',
      rename: 'Nimeä uudelleen',
      removeConfirm: 'Poistetaanko tämä osoite?'
    },
    download: {
      input: 'Etälevykuvan URL',
      ok: 'OK',
      disabled:
        'Levykuvia ei voi nyt ladata eikä lähettää, koska tallennustila ei ole kirjoitettavissa. Jos levykuva on liitetty, irrota se ja kytke sitten virtuaalilevy pois päältä, jotta tallennustila on taas kirjoitettavissa.',
      diskShared: 'Sammuta virtuaalilevy käyttääksesi levykuvan latausta',
      mountedImage:
        'Tämä levykuva on liitettynä, irrota se ennen samannimisen tiedoston lähettämistä',
      uploadbox: 'Pudota tiedosto tähän tai valitse napsauttamalla',
      inputfile: 'Levykuvatiedosto',
      NoISO: 'Ei levykuvaa',
      complete: 'Lataus valmis',
      uploadComplete: 'Lähetys valmis',
      downloading: 'Ladataan',
      uploading: 'Lähetetään',
      failed: 'Siirto epäonnistui',
      uploadFailed: 'Lähetys epäonnistui',
      stalled: 'Siirto pysähtyi, tarkista yhteys ja yritä uudelleen',
      canceled: 'Lähetys peruutettu',
      downloadCanceled: 'Lataus peruttu',
      cancel: 'Peruuta',
      remoteDisabled:
        'ISO-etälataus on poistettu käytöstä kohdassa Asetukset > Käyttäjä > Mieltymykset',
      remoteFailed: 'ISO-etälataus epäonnistui',
      sha256: 'Valinnainen SHA-256-tarkistussumma',
      sha256Placeholder: 'Anna 64-merkkinen SHA-256-tarkistussumma',
      invalidSHA256: 'SHA-256:n on oltava 64-merkkinen heksadesimaalimerkkijono',
      checksumFailed: 'Lataus epäonnistui: SHA-256-tarkistus epäonnistui'
    },
    power: {
      title: 'Virta',
      showConfirm: 'Vahvistus',
      showConfirmTip: 'Virtatoiminnot vaativat lisävahvistuksen',
      reset: 'Nollaa',
      powerShort: 'Virtapainike: lyhyt painallus',
      powerLong: 'Virtapainike: pitkä painallus',
      resetConfirm: 'Painetaanko nollauspainiketta?',
      powerConfirm: 'Painetaanko virtapainiketta?',
      okBtn: 'Kyllä',
      cancelBtn: 'Ei'
    },
    settings: {
      title: 'Asetukset',
      about: {
        title: 'Tietoja',
        information: 'Tiedot',
        ip: 'IP-osoite',
        mdns: 'Paikallinen osoite',
        application: 'Sovelluksen versio',
        uptime: 'Käyttöaika',
        community: 'Yhteisö',
        credit: 'Perustuu Sipeedin <a1>NanoKVM</a1>:ään ja woffkon <a2>Hardened NanoKVM</a2>:ään',
        creditPerformance:
          'Suorituskykyparannukset projektista <a1>NanoKVM OS</a1>, tekijä dormancygrace',
        hostname: 'Laitteen nimi',
        changeIn: 'Muuta kohdassa {{path}}',
        updateIn: 'Päivitä kohdassa {{path}}',
        toggleIn: 'Kytke päälle tai pois kohdassa {{path}}'
      },
      appearance: {
        title: 'Mieltymykset',
        display: 'Näyttö',
        language: 'Kieli',
        languageDesc: 'Käyttöliittymän kieli',
        webTitle: 'Verkkosivun otsikko',
        webTitleDesc: 'Selainvälilehdessä näkyvä otsikko',
        deviceWide: 'Koskee koko laitetta, ei vain tätä tiliä',
        layoutMode: 'Käyttöliittymän asettelu',
        layoutModeDesc: 'Käytä tässä selaimessa puhelin-/kosketusasettelua',
        layoutAuto: 'Automaattinen',
        layoutMobile: 'Puhelin',
        keyboard: 'Näppäimistö',
        keyboardLanguage: 'Näytön kieli',
        keyboardLanguageDesc: 'Näyttönäppäimistön asettelu',
        keyboardSystem: 'Näytön järjestelmä',
        keyboardSystemDesc: 'Windows- tai Mac-muuntonäppäimet',
        menuBar: {
          title: 'Valikkopalkki',
          mode: 'Näyttötila',
          modeDesc: 'Valikkopalkin näyttötapa',
          modeOff: 'Pois',
          modeAuto: 'Piilota automaattisesti',
          modeAlways: 'Aina näkyvissä',
          keyboardLedStatus: 'Näppäimistön lukitusilmaisimet',
          keyboardLedStatusDesc: 'Näytä etäkoneen Num Lock-, Caps Lock- ja Scroll Lock -tila',
          icons: 'Alavalikon kuvakkeet',
          terminalWarningTitle: 'Otetaanko webterminaali käyttöön?',
          terminalWarningDesc:
            'Pääte antaa selaimesta täyden hallinnan laitteeseen. Ota se käyttöön vain luotetussa verkossa ja poista käytöstä, kun olet valmis.',
          terminalWarningConfirm: 'Ota käyttöön',
          remoteDownload: 'Lataa ISO etänä',
          remoteDownloadWarningTitle: 'Otetaanko ISO-etälataus käyttöön?',
          remoteDownloadWarningDesc:
            'Laite lataa ISO-levykuvan linkistä ja tallentaa sen hakemistoon /data. Ota käyttöön vain luotettaville linkeille ja poista käytöstä, kun olet valmis.',
          remoteDownloadWarningConfirm: 'Ota käyttöön'
        }
      },
      keyboardLedStatus: {
        groupLabel: 'Etänäppäimistön lukitusten tila',
        indicatorLabel: '{{label}}: {{state}}',
        numLock: 'Num Lock',
        numLockShort: 'Num',
        capsLock: 'Caps Lock',
        capsLockShort: 'Caps',
        scrollLock: 'Scroll Lock',
        scrollLockShort: 'Scr',
        on: 'Päällä',
        off: 'Pois',
        unknown: 'Tuntematon'
      },
      device: {
        title: 'Laite',
        minutes: 'min',
        sections: {
          general: 'Yleiset',
          connectivity: 'Yhteydet',
          hostConnection: 'Isäntäyhteys',
          inputOutput: 'Syöte ja tuloste'
        },
        oled: {
          title: 'OLEDin aikakatkaisu',
          description: 'Joutoaika ennen OLED-näytön sammumista',
          keepOn: 'OLED aina päällä',
          keepOnDescription: 'Älä sammuta OLED-näyttöä koskaan'
        },
        ssh: {
          description: 'Salli etäkirjautuminen SSH:n kautta',
          tip: 'Aseta vahva salasana kohdassa Käyttäjä > Profiili > Salasana ennen tämän asetuksen käyttöönottoa'
        },
        sshKeys: {
          section: 'Suojattu komentotulkki',
          passwordLogin: 'Kirjautuminen salasanalla',
          on: 'Päällä',
          off: 'Pois',
          passwordLoginOnDesc:
            'Kytkeytyy pois, kun SSH-avain on lisätty tai kaksivaiheinen tunnistautuminen on päällä',
          passwordLoginOffDesc:
            'Pois, kun SSH-avain on lisätty tai kaksivaiheinen tunnistautuminen on päällä, joten SSH hyväksyy vain avaimia',
          unnamed: 'Nimetön avain',
          keyFor: 'Avain kohteelle {{label}}',
          options: 'Asetukset',
          removeConfirm: 'Poistetaanko tämä avain?',
          add: 'Julkinen avain',
          addDesc: 'Tietokone, jolla on vastaava yksityinen avain, voi kirjautua root-käyttäjänä',
          addButton: 'Lisää',
          addTitle: 'Lisää SSH-avain',
          addHelp:
            'Liitä yhdistävän tietokoneen julkinen avain, esimerkiksi tiedoston ~/.ssh/id_ed25519.pub sisältö. Nimi on valinnainen.',
          labelPlaceholder: 'Nimi',
          lockout:
            'SSH hyväksyy vain avaimia, kun kaksivaiheinen tunnistautuminen on päällä, eikä yhtään avainta ole lisätty. Lisää avain, jotta voit kirjautua SSH:lla.'
        },
        swap: {
          title: 'Swap',
          description: 'Käytä swap-tiedostoa, kun muisti on vähissä',
          size: 'Swapin koko',
          sizeDescription: 'Swap-tiedoston koko',
          tip: 'Tämän ominaisuuden käyttö voi lyhentää SD-kortin käyttöikää'
        },
        mouseJiggler: {
          title: 'Hiiren liikuttaja',
          description: 'Estä etäkoneen lepotila',
          disable: 'Poista käytöstä',
          absolute: 'Absoluuttinen tila',
          relative: 'Suhteellinen tila'
        },
        sessionLock: {
          title: 'Istunnon lukitus',
          description: 'Vaadi kirjautuminen uudelleen tämän ajan jälkeen'
        },
        mdns: {
          description: 'Mahdollistaa laitteen tavoittamisen sen .local-nimellä',
          tip: 'Ei tarvita, jos yhdistät IP-osoitteella tai DNS ratkaisee jo isäntänimen'
        },
        hdmi: {
          description: 'Ota HDMI-/monitorilähtö käyttöön',
          idleTimeoutTitle: 'Kaappauksen joutilasaika',
          idleTimeoutDescription: 'Aika ilman katselijoita ennen HDMI-kaappauksen pysähtymistä'
        },
        hidOnly: 'HID-Only-tila',
        hidOnlyDesc:
          'Parantaa yhteensopivuutta isäntälaitteen kanssa, jos hiiri tai näppäimistö lakkaa reagoimasta',
        hidOnlyTip: 'Virtuaalilaitteet pysähtyvät ja jäljelle jäävät vain näppäimistö ja hiiri',
        disk: 'Virtuaalilevy',
        diskDesc: 'Liitä SD-kortti etäkoneeseen',
        diskLocked: 'Pois päältä, kun levykuva on liitettynä, ja käyttöönotto peruu liitoksen',
        diskEnable: 'Ota virtuaalilevy käyttöön',
        diskEnableConfirmTitle: 'Otetaanko virtuaalilevy käyttöön?',
        networkChange: 'Muuta virtuaaliverkkoa',
        networkChangeConfirmTitle: 'Muutetaanko virtuaaliverkkoa?',
        diskCancelMount: 'Virtuaalilevyn käyttöönotto peruu liitetyn levykuvan.',
        networkCancelMount:
          'Virtuaaliverkon muuttaminen käynnistää USB-yhteyden uudelleen. Tämä peruu liitetyn levykuvan ja ottaa virtuaalilevyn käyttöön.',
        diskTransferRunning:
          'Levykuvan siirto on käynnissä. Odota sen päättymistä, ennen kuin otat virtuaalilevyn käyttöön.',
        network: 'Virtuaaliverkko',
        networkDesc: 'Liitä virtuaalinen verkkokortti etäkoneeseen',
        usbWakeup: 'USB-herätys',
        usbWakeupDesc: 'Salli näppäimistön tai hiiren tapahtumien herättää etäisäntä',
        usbWakeupTip: 'Poista käytöstä, jos isäntä kirjaa toistuvia USB wakeup -viestejä',
        hostname: {
          description: 'Tämän laitteen nimi verkossa',
          reachable: 'Tavoitettavissa paikallisverkossa osoitteella {{address}}'
        },
        rebootRequired: 'Vaatii uudelleenkäynnistyksen',
        rebootPending: 'Uudelleenkäynnistys vaaditaan: {{reasons}}',
        rebootReasons: {
          systemUpdate: 'Järjestelmäpäivitys'
        },
        reboot: 'Käynnistä uudelleen',
        rebootDesc: 'Käynnistetäänkö laite uudelleen?',
        poweroff: 'Sammuta',
        poweroffDesc: 'Sammutetaanko laite?'
      },
      network: {
        title: 'IP & DNS',
        connection: 'Yhteys',
        configuration: 'Määritys',
        wifi: {
          title: 'Wi-Fi',
          description: 'Määritä Wi-Fi',
          apMode: 'AP-tila on käytössä, yhdistä Wi-Fiin skannaamalla QR-koodi',
          connect: 'Liity Wi-Fiin',
          connectDesc1: 'Anna verkon nimi ja salasana.',
          disconnect: 'Katkaistaanko yhteys tähän verkkoon?',
          disconnectBtn: 'Katkaise yhteys',
          connected: 'Yhdistetty',
          ssid: 'Verkon nimi',
          password: 'Salasana',
          joinBtn: 'Liity'
        },
        tls: {
          description: 'Tarjoa verkkokäyttöliittymä HTTPS:n kautta',
          tip: 'HTTPS voi lisätä viivettä, erityisesti MJPEG-videotilassa',
          restartTitle: 'Käynnistetäänkö palvelin uudelleen?',
          restartDesc:
            'Protokollan muutos käynnistää palvelimen uudelleen. Selain siirtyy uuteen osoitteeseen {{seconds}} sekunnin kuluttua:',
          restartOk: 'Käytä ja käynnistä uudelleen',
          confirmTitle: 'Pidetäänkö uusi protokolla?',
          confirmDesc:
            'Palvelin käyttää nyt protokollaa {{protocol}}. Se palaa edelliseen protokollaan {{seconds}} sekunnin kuluttua, ellet pidä sitä.',
          confirmKeep: 'Pidä',
          confirmRevert: 'Palaa takaisin',
          reverting:
            'Palataan edelliseen protokollaan. Selain siirtyy siihen osoitteeseen {{seconds}} sekunnin kuluttua.',
          certTitle: 'Säilytetäänkö uusi varmenne?',
          certDesc:
            'Palvelin käyttää nyt uutta varmennetta. Se palaa edelliseen {{seconds}} sekunnin kuluttua, ellet säilytä uutta.',
          certReverted: 'Edellinen varmenne on takaisin'
        },
        trustedProxies: {
          title: 'Luotetut käänteiset välityspalvelimet',
          description:
            'Käänteiset välityspalvelimet, joiden ilmoittamaan asiakkaan osoitteeseen ja protokollaan laite luottaa',
          tip: 'Luettelossa oleva välityspalvelin päättää, minkä asiakasosoitteen kirjautumisraja ja loki tallentavat, joten lisää vain omia välityspalvelimiasi',
          none: 'Ei mitään',
          edit: 'Muokkaa',
          editRow: 'Välityspalvelinluettelo',
          editTitle: 'Muokkaa luotettuja välityspalvelimia',
          editDescription: 'Lisää välityspalvelimia luetteloon tai poista niitä',
          dialogDescription:
            'Anna jokainen käänteinen välityspalvelin sellaisena kuin tämä laite sen näkee, osoitteena tai alueena, kuten 10.0.0.0/24. Laite luottaa siihen, mitä luettelon välityspalvelin kertoo asiakkaasta, joten lisää vain palvelimia, joita hallitset.'
        },
        certificate: {
          title: 'Varmenne',
          desc: 'HTTPS-varmenteen lähde',
          requesting: 'Varmennetta pyydetään',
          selfSigned: 'Itse allekirjoitettu',
          domain: 'Varmenteen verkkotunnus',
          domainDesc:
            'Pitää osoittaa tähän laitteeseen, ja portin 443 pitää olla tavoitettavissa internetistä',
          domainTailscale: 'Tailscalen tälle laitteelle määrittämä',
          domainTip: 'Ota Julkinen verkkokäyttö käyttöön kohdassa Verkko > Palomuuri, jotta tähän laitteeseen pääsee internetistä',
          domainInvalid: 'Käytä koko verkkotunnusta, esimerkiksi kvm.example.org',
          email: 'Varmenteen sähköposti',
          emailDesc: "Valinnainen, Let's Encryptin ilmoituksia varten",
          emailInvalid: 'Käytä osoitetta, kuten nimi@example.org',
          validUntil: 'Varmenne voimassa asti',
          valid: 'Voimassa',
          expiresSoon: 'Vanhenee pian',
          expired: 'Vanhentunut',
          lastRenewal: 'Varmenne viimeksi uusittu',
          renewed: 'Uusittu',
          failed: 'Epäonnistui',
          renewNow: 'Varmenteen uusinta',
          renewNowDesc: 'Pyydä uusi varmenne odottamatta',
          renewBtn: 'Uusi',
          applyTitle: 'Vaihda varmenne',
          applyOk: 'Käytä',
          applyAcme:
            "Laite pyytää varmennetta Let's Encryptiltä. Let's Encrypt ottaa tarkistusta varten yhteyden porttiin 443 internetistä, mikä voi kestää jopa minuutin. Jos pyyntö epäonnistuu, nykyinen varmenne pysyy käytössä.",
          applyTailscale:
            'Laite hakee varmenteen Tailscalelta, mikä voi kestää jopa minuutin. Jos pyyntö epäonnistuu, nykyinen varmenne pysyy käytössä.',
          applySelfSigned:
            'Laite palaa omaan itse allekirjoitettuun varmenteeseensa. Selaimet varoittavat siitä.',
          openTitle: 'Avataanko uusi osoite?',
          openDesc:
            'Varmenne on valmis. Avaa alla oleva osoite ja kirjaudu sisään säilyttääksesi sen. Ilman vahvistusta 3 minuutin kuluessa edellinen varmenne palaa.',
          openOk: 'Avaa',
          blockedClock: 'Varmenteita ei voi pyytää ennen kuin laitteen kello on synkronoitu',
          blockedParanoid: "Paranoid-palomuuritila estää Tailscalen ja Let's Encryptin varmenteet",
          tailscaleUnavailable:
            'Tailscale-varmenne ei ole saatavilla, koska Tailscale ei ole käynnissä tai tailnetissä ei ole otettu HTTPS-varmenteita käyttöön'
        },
        dns: {
          title: 'DNS',
          description: 'Määritä laitteen DNS-palvelimet',
          ipv4Title: 'IPv4',
          ipv4Description: 'Määritä langallisen liitännän IPv4-osoite',
          servers: 'Palvelimet',
          dhcp: 'DHCP',
          manual: 'Manuaalinen',
          apply: 'Käytä',
          invalid: 'Anna kelvollinen IPv4- tai IPv6-osoite',
          invalidNetwork: 'Anna kelvollinen IPv4-osoite, aliverkon peite ja reititin',
          saved: 'DNS-asetukset tallennettu',
          redirecting: 'Verkkoasetukset tallennettu. Avataan uusi osoite...',
          saveFailed: 'DNS-asetusten tallennus epäonnistui',
          unsaved: 'Tallentamattomia muutoksia',
          maxServers: 'Enintään {{count}} DNS-palvelinta sallittu',
          dhcpServersDescription: 'DNS-palvelimet haetaan automaattisesti DHCP:lla',
          manualServersDescription: 'IPv4- ja IPv6-palvelimet ovat tuettuja',
          interface: 'Liitäntä',
          ipAddress: 'IP-osoite',
          subnetMask: 'Aliverkon peite',
          router: 'Reititin'
        },
        ipv6: {
          title: 'IPv6',
          description: 'Määritä langallisen liitännän IPv6-osoite',
          disabled: 'Pois käytöstä',
          slaac: 'SLAAC',
          dhcpv6: 'DHCPv6',
          manual: 'Manuaalinen',
          interface: 'Liitäntä',
          state: 'Tila',
          router: 'Reititin',
          addresses: 'Osoitteet',
          dhcpv6Client: 'DHCPv6-asiakas',
          notInstalled: 'Ei asennettu',
          ipAddress: 'IPv6-osoite',
          prefix: 'Prefiksi',
          invalidManual: 'Anna kelvollinen IPv6-osoite, prefiksi ja reititin',
          clientMissing:
            'DHCPv6-asiakasta ei ole asennettu. Asenna ensin vastaava raw-järjestelmäpäivitys.',
          saved: 'IPv6-asetukset tallennettu',
          saveFailed: 'IPv6-asetusten tallennus epäonnistui',
          unsaved: 'Tallentamattomia muutoksia'
        }
      },
      system: {
        title: 'Järjestelmä',
        performance: {
          processor: 'Suoritin',
          overdrive: {
            title: 'Ylikellotus',
            description:
              'Käynnistä valmistajan määrittämillä korkeammilla suorittimen ja videon kellotaajuuksilla',
            tip: 'Jos laite ei käynnisty ylikellotuksella, SD-kortti on kirjoitettava uudelleen',
            unavailable: 'Ei sisälly tähän järjestelmäkuvaan',
            keepTitle: 'Overdrive päivitysten jälkeen',
            keepDescription:
              'Järjestelmäpäivitys palauttaa laitteen vakiotaajuuksille, ellei tämä ole päällä',
            confirmTitle: 'Otetaanko ylikellotus käyttöön?',
            confirmText:
              'Jos laite ei käynnisty ylikellotuksella, sinun on kirjoitettava SD-kortti uudelleen sen palauttamiseksi. Muutos tulee voimaan seuraavan uudelleenkäynnistyksen jälkeen.',
            confirmOk: 'Ota käyttöön'
          },
          watchdog: {
            title: 'Laitteistovahtikoira',
            description: 'Käynnistä laite automaattisesti uudelleen, kun se lakkaa vastaamasta',
            unavailable: 'Ei sisälly tähän järjestelmäkuvaan',
            notRunning: 'Ei ole käynnissä tällä hetkellä',
            lastRestart: 'Viimeisin uudelleenkäynnistys',
            lastRestartCaption: 'Viimeisin syy järjestelmän uudelleenkäynnistykseen',
            reasonPowerOn: 'Virran kytkentä',
            reasonRestart: 'Uudelleenkäynnistystä pyydetty',
            reasonWatchdog: 'Vahtikoiran nollaus',
            reasonOverheat: 'Ylikuumenemissuoja',
            reasonUnknown: 'Tuntematon'
          },
          recovery: 'Palautuminen',
          memory: 'Muisti'
        },
        monitor: {
          processorClock: 'CPU-alijärjestelmä',
          videoClock: 'Videoalijärjestelmä',
          videoClockCaption: 'Videon kellotaajuus',
          cpuClockCaption: 'CPU:n kellotaajuus',
          overdrive: 'Ylikellotus',
          temperature: 'Suorittimen lämpötila',
          lastMinutes: 'Viimeiset 5 minuuttia',
          ram: 'RAM',
          off: 'Pois',
          ramHistory: 'RAM-muistin käyttö',
          cpuLoad: 'Suorittimen kuormitus',
          cpuLoadCaption: 'Käyttäjä {{user}} prosenttia, järjestelmä {{system}} prosenttia',
          cpuUtilization: 'Suorittimen käyttöaste',
          swapUtilization: 'Swapin käyttöaste',
          swapSizeLastMinutes: '{{size}}, viimeiset 5 minuuttia',
          percent: '{{percent}} prosenttia',
          percentUsed: '{{percent}} prosenttia käytössä',
          sizeOf: '{{used}} / {{total}}',
          systemPartition: 'Järjestelmäosio',
          dataPartition: 'Dataosio',
          unavailable: 'Ei saatavilla',
          noReadings: 'Laite ei palauta lukemia',
          refresh: 'Tämä sivu päivittyy sekunnin välein'
        },
        sections: {
          time: 'Aika',
          firewall: 'Palomuuri',
          systemLog: 'Lokitus',
          performance: 'Suorituskyky',
          monitor: 'Valvonta',
          services: 'Palvelut',
          webInterface: 'Suojattu verkkoyhteys'
        },
        time: {
          saveFailed: 'Aika-asetusten tallennus epäonnistui',
          saved: 'Aika-asetukset tallennettu',
          syncFailed: 'Ajan synkronointi epäonnistui',
          synced: 'Aika synkronoitu',
          invalidServers: 'Syötä vähintään yksi NTP-palvelin',
          maxServers: 'Enintään {{count}} NTP-palvelinta sallittu',
          refresh: 'Päivitä',
          syncNowTitle: 'Ajan synkronointi',
          syncNow: 'Synkronoi',
          syncNowDesc: 'Aseta kello NTP-palvelimilta nyt',
          save: 'Tallenna',
          ntp: {
            title: 'NTP',
            description: 'Synkronoi laitteen aika määritetyiltä NTP-palvelimilta'
          },
          networkTime: 'Verkkoaika',
          clock: {
            title: 'Kello',
            description: 'Aseta paikallinen aikavyöhyke lokien ja käyttöliittymän käyttöön',
            current: 'Nykyinen aika',
            timezone: 'Aikavyöhyke'
          },
          servers: {
            title: 'NTP-palvelimet',
            description:
              'Käytä julkisia oletuspalvelimia, paikallista reititintä tai omia NTP-palvelimia',
            useRouter: 'Käytä reititintä',
            useDefaults: 'Käytä oletuksia',
            presets: 'Palvelinten esiasetukset',
            presetsDesc: 'Korvaa palvelinluettelo esiasetuksella'
          }
        },
        firewall: {
          saveFailed: 'Palomuuriasetusten käyttöönotto epäonnistui',
          saved: 'Palomuuriasetukset otettu käyttöön',
          enableHttpsFirst:
            'Ota HTTPS käyttöön ennen palomuuritilan Rajoitettu tai Paranoidi käyttöönottoa',
          httpsRequired:
            'Tilat Rajoitettu ja Paranoidi ovat pois käytöstä, kunnes HTTPS otetaan käyttöön kohdassa Verkko > Palvelut',
          mode: {
            title: 'Palomuuritila',
            baseline: 'Perus',
            baselineDesc:
              'Avoin yhteensopivuusprofiili. Palomuuri on käynnissä, mutta saapuvia lähteitä ei rajoiteta. Käytä vain luotetuissa verkoissa.',
            moderate: 'Kohtuullinen',
            moderateDesc:
              'Oletusprofiili. Säilyttää tilan Perus palvelut, mutta hyväksyy uudet saapuvat yhteydet vain yksityisistä, link-local- tai loopback-alueista. Lähtevä liikenne pysyy avoimena.',
            restricted: 'Rajoitettu',
            restrictedDesc:
              'Vain paikallinen HTTPS ja SSH sekä lähtevä DNS, NTP, syslog ja verkkopäivitykset. DHCP ja välttämätön IPv6-liikenne pysyvät käytettävissä. WebRTC on estetty.',
            paranoid: 'Paranoidi',
            paranoidDesc:
              'Vain paikallinen HTTPS-yhteys. Estää SSH:n, HTTP:n, verkkopäivitykset ja muut lähtevän liikenteen verkko-ominaisuudet. Offline-päivitysten lähetys ja jo valmisteltu asennus pysyvät käytettävissä.',
            current: 'Nykyinen',
            default: 'Oletus',
            localOnly: 'Vain paikallinen',
            openTag: 'Saapuva avoin',
            httpsRequiredTag: 'HTTPS vaaditaan',
            outboundOpen: 'Lähtevä avoin',
            outboundLimited: 'Lähtevä rajoitettu',
            httpsOnly: 'Vain HTTPS'
          },
          moderate: {
            apply: 'Siirry tilaan Kohtuullinen',
            confirmTitle: 'Siirrytäänkö tilaan Kohtuullinen?',
            confirmDesc:
              'Vain paikallisverkon laitteet voivat avata uusia yhteyksiä laitteeseen. Lähtevä liikenne pysyy avoinna.'
          },
          restricted: {
            enable: 'Siirry tilaan Rajoitettu',
            confirmTitle: 'Siirrytäänkö tilaan Rajoitettu?',
            confirmDesc:
              'HTTPS ja SSH ovat käytettävissä vain paikallisen verkon laitteista. Lähtevä DNS, ajan synkronointi, lokit ja päivitykset toimivat edelleen. WebRTC ja kaikki muu liikenne estetään.'
          },
          paranoid: {
            enable: 'Siirry tilaan Paranoidi',
            confirmTitle: 'Siirrytäänkö tilaan Paranoidi?',
            confirmDesc:
              'Vain HTTPS paikallisesta verkosta pysyy auki. SSH, verkkopäivitykset ja kaikki muu liikenne estetään.'
          },
          baseline: {
            apply: 'Siirry tilaan Perus',
            confirmTitle: 'Siirrytäänkö tilaan Perus?',
            confirmDesc:
              'Palomuuri pysyy päällä, mutta jokainen, joka tavoittaa laitteen verkon kautta, voi yhdistää sen palveluihin.'
          },
          publicHttps: {
            title: 'Julkinen verkkokäyttö',
            desc: 'Sallii kenen tahansa internetissä käyttää verkkokäyttöliittymää HTTPS-yhteydellä',
            tip: 'Ota kaksivaiheinen tunnistautuminen käyttöön kohdassa Käyttäjä > Profiili vahvemman suojan saamiseksi luvatonta käyttöä vastaan',
            confirmTitle: 'Avataanko verkkokäyttöliittymä internetiin?',
            confirmDesc: 'Kuka tahansa internetissä voi silloin avata kirjautumissivun. Pidä kaksivaiheinen kirjautuminen päällä.',
            confirmOk: 'Salli julkinen käyttö',
            alreadyOpen: 'Jo päällä Baseline-tilassa',
            needsHttps: 'Ota ensin HTTPS käyttöön'
          },
          rules: {
            title: 'Nykyiset säännöt',
            empty: 'Ei sääntöjä'
          }
        },
        saveChanges: 'Tallenna muutokset',
        unsaved: 'Tallentamattomia muutoksia'
      },
      systemLog: {
        saveFailed: 'Lokiasetusten tallennus epäonnistui',
        saved: 'Lokiasetukset tallennettu',
        invalidHost: 'Syötä syslog-palvelimen isäntä',
        logLoadFailed: 'Lokien lataus epäonnistui',
        save: 'Tallenna',
        test: 'Lähetä testiloki',
        testSent: 'Testiloki lähetetty',
        testFailed: 'Testilokin lähetys epäonnistui',
        remote: {
          title: 'Etälokitus',
          forward: 'Järjestelmälokin välitys',
          description: 'Välitä järjestelmäviestit etäpalvelimelle',
          host: 'Palvelin',
          hostDesc: 'Syslog-palvelimen isäntänimi tai IPv4-osoite',
          port: 'Portti',
          protocol: 'Syslog-palvelimen UDP-portti'
        },
        local: {
          title: 'Järjestelmälokin puskuri',
          description:
            'Nykyiset lokit säilytetään RAMissa polussa {{path}}, jotta SD-kortille ei kirjoiteta',
          priority: 'Vähimmäisprioriteetti',
          priorityDesc: 'Pienin kiireellisyys, jolla viesti kirjataan lokiin',
          buffer: 'Puskurin koko',
          bufferDesc: 'Lokin koko, jossa tiedosto kierrätetään',
          rotations: 'Kierrot',
          rotationsDesc: 'Säilytettävien kierrätettyjen lokitiedostojen määrä',
          compact: 'Tiivis tulostus',
          compactDesc: 'Jätä isäntänimi ja facility pois jokaiselta riviltä',
          stripTimestamps: 'Aikaleimojen poisto',
          stripTimestampsDesc: 'Poista lähettäjän lisäämät aikaleimat; syslog lisää omansa'
        },
        kernel: {
          title: 'Kernel-lokitus',
          enabled: 'Kernel-lokin tallennus',
          enabledDesc: 'Tallenna kernel-viestit järjestelmälokiin',
          consoleLevel: 'Konsolitaso',
          consoleLevelDesc: 'Pienin kiireellisyys, jolla kernel-viesti tulostetaan konsoliin'
        },
        viewer: {
          title: 'Järjestelmäloki',
          refresh: 'Päivitä',
          empty: 'Ei lokimerkintöjä',
          truncated: 'Vain uusimmat lokitiedot näytetään',
          linesUnit: 'riviä'
        },
        level: {
          '1': '1 - Hälytys',
          '2': '2 - Kriittinen',
          '3': '3 - Virhe',
          '4': '4 - Varoitus',
          '5': '5 - Huomautus',
          '6': '6 - Info',
          '7': '7 - Debug',
          '8': '8 - Kaikki'
        }
      },
      users: {
        title: 'Tilit',
        existing: 'Olemassa olevat tilit',
        newTitle: 'Uusi tili',
        newHint: 'Luo uusi käyttäjä. Katselijat voivat katsoa näyttöä. Operaattorit voivat lisäksi ohjata kohdekonetta. Ylläpitäjät voivat lisäksi muuttaa laitteen asetuksia ja hallita tilejä.',
        roles: {
          viewer: 'Katselija',
          operator: 'Operaattori',
          admin: 'Ylläpitäjä'
        },
        you: 'Tämä olet sinä',
        add: 'Lisää tili',
        added: 'Tili lisätty',
        roleChanged: 'Rooli vaihdettu. Tilin täytyy kirjautua uudelleen sisään.',
        reset: 'Nollaa salasana',
        resetTitle: 'Nollaa käyttäjän {{username}} salasana',
        resetHelp: 'Tili kirjataan ulos ja se käyttää tästä lähtien uutta salasanaa.',
        yourPassword: 'Salasanasi',
        wrongPassword: 'Salasanasi on väärä',
        resetDone: 'Salasana vaihdettu',
        deleteTitle: 'Poistetaanko {{username}}?',
        deleted: 'Tili poistettu'
      },
      user: {
        title: 'Käyttäjä'
      },
      networking: {
        title: 'Verkko'
      },
      wireguard: {
        title: 'WireGuard',
        tunnel: 'Salattu tunneli',
        device: 'Tämä laite',
        description: 'Ota yhteys tähän KVM-laitteeseen WireGuard-tunnelin kautta',
        unavailable: 'WireGuardia ei ole asennettu tähän laitteeseen',
        blocked: 'Palomuuritila Paranoidi estää WireGuardin',
        needsKey: 'WireGuard tarvitsee yksityisen avaimen. Aseta tai luo se ensin.',
        saved: 'WireGuard-asetukset tallennettu',
        save: 'Tallenna muutokset',
        unsaved: 'Tallentamattomia muutoksia',
        invalid: 'Tarkista korostetut kentät',
        invalidAddress: 'Anna osoite peitteineen, esimerkiksi 10.0.0.1/24',
        invalidKey: 'Anna 44-merkkinen WireGuard-avain',
        invalidEndpoint: 'Anna isäntänimi tai IP-osoite',
        invalidPort: 'Anna portti väliltä 1–65535',
        invalidRanges: 'Käytä IPv4-alueita, kuten 10.0.0.0/24, älä 0.0.0.0/0',
        status: {
          connected: 'Yhdistetty',
          waiting: 'Odotetaan peeriä',
          stopped: 'Pysäytetty',
          handshake: 'Viimeisin kättely {{time}}'
        },
        privateKey: {
          title: 'Yksityinen avain',
          description: 'Pysyy tässä laitteessa, eikä sitä näytetä enää koskaan',
          set: 'Asetettu',
          notSet: 'Ei asetettu',
          setBtn: 'Aseta',
          generate: 'Luo',
          modalTitle: 'Aseta yksityinen avain',
          modalDescription: 'Avain tallennetaan tähän laitteeseen, eikä sitä näytetä enää koskaan',
          placeholder: 'Liitä yksityinen avain',
          generateConfirmTitle: 'Luodaanko uusi yksityinen avain?',
          generateConfirmDesc:
            'Nykyinen avain lakkaa toimimasta. Lisää uusi julkinen avain sen jälkeen peerille.',
          removeConfirmTitle: 'Poistetaanko yksityinen avain?',
          removeConfirmDesc:
            'WireGuard sammutetaan, ja se pysyy pois päältä, kunnes uusi avain on asetettu.'
        },
        publicKey: {
          title: 'Julkinen avain',
          description: 'Lisää se peerin asetuksiin'
        },
        address: {
          title: 'Osoite',
          description: 'KVM-laitteen osoite tunnelissa ja sen peite'
        },
        peer: {
          title: 'Peer',
          publicKey: 'Julkinen avain',
          publicKeyDescription: 'Etäpeerin julkinen avain',
          server: 'Palvelin',
          serverDescription: 'Peerin isäntänimi tai IP-osoite',
          port: 'Portti',
          portDescription: 'Peerin UDP-portti, yleensä 51820',
          allowedIps: 'Sallitut IP-osoitteet',
          allowedIpsDescription: 'Peerin osoite tai alue tunnelissa, esimerkiksi 10.0.0.0/24',
          keepalive: 'Keepalive',
          keepaliveDescription: 'Sekuntia keepalive-pakettien välillä, tarpeen reitittimen takana'
        }
      },
      tailscale: {
        title: 'Tailscale',
        enableDesc: 'Ota yhteys tähän KVM-laitteeseen Tailscale-verkon kautta',
        service: 'Palvelu',
        performance: 'Suorituskyky',
        memory: {
          title: 'Muistin optimointi',
          tip: 'Vähentää Tailscalen muistinkäyttöä, käynnistä Tailscale uudelleen, jotta muutos tulee voimaan'
        },
        swap: {
          title: 'Swap-tiedosto',
          tip: 'Jos ongelmat jatkuvat muistin optimoinnin jälkeen, kokeile ottaa swap-tiedosto käyttöön',
          sizeTip:
            'Tämä asettaa tiedoston kooksi 128 Mt; voit muuttaa sitä kohdassa Järjestelmä > Suorituskyky'
        },
        restartTitle: 'Palvelun uudelleenkäynnistys',
        restartDesc: 'Ottaa muuttuneet asetukset käyttöön tai yhdistää uudelleen, jos Tailscale on jumissa',
        restartBtn: 'Käynnistä uudelleen',
        restart: 'Käynnistetäänkö Tailscale uudelleen?',
        bootTitle: 'Palvelun automaattinen käynnistys',
        stop: 'Pysäytetäänkö Tailscale?',
        bootDesc: 'Käynnistää Tailscalen nyt ja aina laitteen käynnistyessä, pois kytkeminen pysäyttää sen',
        stopConfirm:
          'Palvelu pysäytetään, eikä se käynnisty automaattisesti. Tähän KVM-laitteeseen ei enää pääse Tailscale-verkon kautta.',
        startTimeout: 'Tailscalen käynnistyminen kestää liian kauan, tarkista hetken kuluttua uudelleen',
        notInstall: 'Tailscalea ei ole asennettu',
        install: 'Asenna',
        installing: 'Asennetaan',
        failed: 'Asennus epäonnistui',
        retry: 'Päivitä ja yritä uudelleen tai asenna käsin.',
        download: 'Lataa',
        package: 'asennuspaketti',
        unzip: 'ja pura se',
        upTailscale: 'Lataa tailscale laitteen hakemistoon /usr/bin/',
        upTailscaled: 'Lataa tailscaled laitteen hakemistoon /usr/sbin/',
        refresh: 'Päivitä nykyinen sivu',
        notRunning: 'Tailscale ei ole käynnissä. Käynnistä se kytkemällä päälle "Palvelun automaattinen käynnistys".',
        notLogin:
          'Laitetta ei ole vielä sidottu. Kirjaudu sisään sitoaksesi sen Tailscale-tiliisi.',
        urlPeriod: 'Tämä URL on voimassa 10 minuuttia',
        loginAt: 'Kirjaudu osoitteessa',
        login: 'Kirjaudu',
        loginSuccess: 'Kirjautuminen onnistui',
        deviceName: 'Laitteen nimi',
        deviceIP: 'Laitteen IP',
        account: 'Tili',
        logout: 'Kirjaudu ulos',
        logoutDesc: 'Kirjaudutaanko ulos Tailscalesta?',
        uninstall: 'Poista',
        uninstallDesc: 'Poistetaanko Tailscale?',
        okBtn: 'Kyllä',
        cancelBtn: 'Ei'
      },
      update: {
        title: 'Päivitykset',
        currentVersion: 'Nykyinen versio',
        latestVersion: 'Uusin versio',
        queryFailed: 'Version haku epäonnistui',
        updateFailed: 'Päivitys epäonnistui',
        paranoidBlocked: 'Palomuuritila Paranoidi estää verkkopäivitykset',
        paranoidBlockedDesc:
          'GitHub-tarkistukset ja lataukset tarvitsevat ulospäin suuntautuvan verkkoyhteyden. Offline-lataus ja jo valmistellut asennukset ovat edelleen käytettävissä.',
        available: 'Päivitys on saatavilla, ota se käyttöön heti napsauttamalla Päivitä',
        applicationUpdateTitle: 'Sovelluspäivitys',
        systemUpdateTitle: 'Järjestelmäpäivitys',
        applicationWaitTitle: 'Asennetaan sovelluspäivitystä',
        applicationWaitInstalling: 'Asennetaan versiota {{version}}',
        applicationWaitRestarting:
          'Sovellus käynnistyy uudelleen. Tämä sivu latautuu uudelleen, kun sovellus on takaisin.',
        applicationWaitDesc: 'Älä sulje tätä sivua.',
        confirm: 'Päivitä',
        badge: {
          checking: 'Tarkistetaan',
          latest: 'Ajan tasalla',
          available: 'Päivitys saatavilla',
          failed: 'Tarkistus epäonnistui',
          local: 'Paikallinen paketti'
        },
        application: {
          title: 'Sovellus'
        },
        system: {
          queryFailed: 'Järjestelmäversion haku epäonnistui',
          appUpdateRequired:
            'Päivitä sovellus versioon {{version}} ennen tämän järjestelmäpäivityksen asentamista',
          requiredAppVersion: 'Vaadittu sovellusversio',
          requiresApp: 'Vaatii sovellusversion {{version}} tai uudemman',
          downloadFailed: 'Lataus tai varmistus epäonnistui',
          available: 'Järjestelmäpäivitys on saatavilla, valmistele se napsauttamalla Lataa',
          downloading: 'Ladataan ja varmistetaan järjestelmäpäivitystä...',
          download: 'Lataa',
          installing: 'Asennetaan valmisteltua järjestelmäpäivitystä...',
          install: 'Asenna',
          installFailed: 'Asennus epäonnistui',
          installConfirmTitle: 'Asennetaanko järjestelmäpäivitys?',
          installConfirmDesc:
            'Järjestelmätiedostot korvataan vahvistetulla paketilla. Uudelleenkäynnistys vaaditaan.',
          rawInstallConfirmDesc:
            'Järjestelmä kirjoitetaan SD-kortille ja laite käynnistyy uudelleen. Se kestää useita minuutteja, joten pidä virta kytkettynä.',
          rawInstallWarning:
            'Automaattista palautusta ei ole. Jos käynnistys epäonnistuu, kirjoita SD-kortti uudelleen.',
          rawWaitTitle: 'Asennetaan järjestelmäpäivitystä',
          rawWaitWriting: 'Uutta järjestelmää kirjoitetaan SD-kortille',
          rawWaitRestarting:
            'Laite käynnistyy uudelleen. Tämä sivu latautuu uudelleen, kun laite on takaisin.',
          rawWaitDesc:
            'Tämä kestää noin kolme minuuttia. Pidä virta kytkettynä äläkä sulje tätä sivua.',
          rawWaitSlow:
            'Tämä kestää odotettua kauemmin. Odota vielä muutama minuutti ennen virran katkaisua.',
          rebootRequired: 'Uudelleenkäynnistys vaaditaan tämän järjestelmätilan aktivoimiseksi.',
          rollingBack: 'Palautetaan järjestelmäpäivitystä...',
          rollback: 'Palauta',
          rollbackDone: 'Palautus valmisteltu',
          rollbackFailed: 'Palautus epäonnistui',
          rollbackConfirmTitle: 'Palautetaanko järjestelmäpäivitys?',
          rollbackConfirmDesc:
            'Järjestelmätiedostot palautetaan viimeisimmästä varmuuskopiosta. Uudelleenkäynnistys vaaditaan.',
          stagedDesc: 'Järjestelmäpäivitys on ladattu ja varmennettu, voit asentaa sen nyt',
          refresh: 'Päivitä',
          releaseNotes: 'Julkaisutiedot',
          systemVersion: 'Järjestelmän versio',
          kernel: 'Ytimen versio',
          stagedVersion: 'Valmisteltu versio',
          archive: 'Arkisto',
          requiredFree: 'Vaadittu vapaa tila',
          fileCount: 'Tiedostot',
          rawImages: 'Raw-imaget',
          progress: 'Edistyminen',
          progressMessage: 'Edistymisviesti',
          pendingVersion: 'Odottava versio',
          bootHealth: 'Käynnistyksen kunto',
          healthy: 'Kunnossa',
          unhealthy: 'Vaatii huomiota',
          rollbackBackup: 'Palautusvarmuuskopio'
        },
        offline: {
          title: 'Sovelluspaketti',
          desc: 'Asenna sovelluspaketti tältä tietokoneelta. Palvelin käynnistyy sen jälkeen uudelleen.',
          installTitle: 'Asennetaanko sovelluspäivitys?',
          installDesc:
            'Sovellus korvataan ja palvelin käynnistyy uudelleen. Sinun täytyy kirjautua sisään uudelleen.'
        },
        local: {
          title: 'Järjestelmäpaketti',
          desc: 'Asenna järjestelmäpaketti tältä tietokoneelta. Yksi tiedosto sisältää arkiston ja sen allekirjoitetut metatiedot.',
          choose: 'Lataa',
          invalidFile: 'Valitse paketti, jonka pääte on .tar tai .tar.gz.',
          diskTitle: 'Sammutetaanko virtuaalilevy?',
          diskWarn:
            'Paketti tallennetaan hakemistoon /data, joka on vain luettavissa, kun virtuaalilevy on päällä. Kun virtuaalilevy sammutetaan, tietokone ei enää pääse hakemistoon /data.',
          uploading: 'Lähetetään',
          verifying: 'Tarkistetaan ja valmistellaan pakettia',
          keyTitle: 'Julkinen avain',
          keyDesc: 'PEM-muotoinen julkinen avain, jolla saa allekirjoittaa itse rakennetut paketit',
          keyNone: 'Avainta ei ole asetettu',
          keySet: 'Aseta avain',
          signer: 'Allekirjoittaja',
          signerLocal: 'Paikallinen avain',
          section: 'Paikalliset päivitykset',
          keyRequired: 'Paikallinen avain vaaditaan'
        }
      },
      account: {
        title: 'Profiili',
        webAccount: 'Verkkotilin nimi',
        password: 'Salasana',
        passwordDesc: 'Vaihda salasana, jolla kirjaudutaan verkkokäyttöliittymään',
        updateBtn: 'Vaihda',
        logoutBtn: 'Kirjaudu ulos',
        logoutDesc: 'Kirjaudutaanko ulos?',
        okBtn: 'Kyllä',
        cancelBtn: 'Ei',
        session: {
          title: 'Istunto'
        },
        logoutOnClose: {
          title: 'Uloskirjautuminen selaimen sulkeuduttua',
          description: 'Päätä istunto, kun selain suljetaan, sen sijaan että se pidetään auki'
        },
        totp: {
          title: 'Kaksivaiheinen tunnistautuminen',
          authenticator: 'Todennussovellus',
          description: 'Vaadi salasanan lisäksi todennussovelluksen aikaperusteinen koodi',
          required: 'Vaaditaan käytännössä',
          disable: 'Poista käytöstä',
          enableTitle: 'Ota kaksivaiheinen tunnistautuminen käyttöön',
          enableDescription:
            'Jatka vahvistamalla salasanasi. Se vaaditaan toisen vaiheen jokaiseen muutokseen.',
          continue: 'Jatka',
          disableTitle: 'Poistetaanko kaksivaiheinen tunnistautuminen käytöstä?',
          disableDescription:
            'Tätä tiliä suojaa jatkossa vain salasana. Jatka vahvistamalla salasanallasi.',
          disableFailed: 'Kaksivaiheisen tunnistautumisen poistaminen käytöstä epäonnistui',
          passwordPlaceholder: 'Nykyinen salasana',
          enrollFailed: 'Käyttöönoton aloittaminen epäonnistui',
          invalidCode: 'Koodi ei täsmää. Kokeile seuraavaa.',
          scan: 'Skannaa tämä QR-koodi todennussovelluksella',
          manualEntry: 'Tai anna tämä avain käsin:',
          codePlaceholder: 'Vahvista antamalla 6-numeroinen koodi',
          confirm: 'Vahvista',
          backupTitle: 'Tallenna varakoodisi nyt',
          backupDescription:
            'Jokainen koodi toimii vain kerran, eikä sitä näytetä uudelleen. Ne ovat ainoa tapa päästä takaisin sisään, jos menetät todennussovelluksesi, ja ne toimivat myös silloin, kun laitteen kelloa ei ole synkronoitu.',
          copy: 'Kopioi',
          copied: 'Varakoodit kopioitu',
          savedThem: 'Olen tallentanut ne',
          remaining: 'Varakoodeja jäljellä: {{remaining}}',
          clockUnsynced:
            'Laitteen kelloa ei ole vielä synkronoitu. Synkronoi aika kohdassa Järjestelmä > Aika ennen käyttöönottoa.',
          noBackupCodes: 'Varakoodeja ei ole jäljellä. Luo uusi sarja valitsemalla Luo.',
          regenerate: 'Uudet varakoodit',
          regenerateOff: 'Käytettävissä, kun todennussovellus on päällä',
          generate: 'Luo',
          regenerateTitle: 'Luodaanko uudet varakoodit?',
          regenerateDescription:
            'Nykyiset varakoodisi lakkaavat toimimasta. Jatka vahvistamalla salasanallasi.',
          regenerateFailed: 'Uusien varakoodien luominen epäonnistui',
          download: 'Lataa',
          copyFailed: 'Kopiointi epäonnistui. Valitse koodit ja kopioi ne käsin.',
          requireTitle: 'Pakollinen toinen tekijä',
          requireDescription:
            'Tilin, jolla ei ole kaksivaiheista tunnistautumista, on otettava se käyttöön ennen laitteen käyttöä',
          requireFailed: 'Vaatimuksen muuttaminen epäonnistui',
          requireOff: 'Kytke todennussovellus ensin päälle',
          requiredTitle: 'Kaksivaiheinen tunnistautuminen vaaditaan',
          requiredDescription:
            'Tämä laite vaatii toisen vaiheen, mutta tällä tilillä sitä ei ole vielä otettu käyttöön. Ota se käyttöön nyt jatkaaksesi.'
        }
      }
    },
    picoclaw: {
      title: 'PicoClaw-avustaja',
      empty: 'Aloita kuvaamalla tehtävä',
      inputPlaceholder: "Kuvaile, mitä haluat PicoClaw'n tekevän",
      newConversation: 'Uusi keskustelu',
      processing: 'Käsitellään...',
      agent: {
        defaultTitle: 'Yleisavustaja',
        defaultDescription: 'Yleinen keskustelu, haku ja työtilan apu',
        kvmTitle: 'Etäohjaus',
        kvmDescription: 'Ohjaa etäkonetta laitteen kautta',
        switched: 'Agentin rooli vaihdettu',
        switchFailed: 'Agentin roolin vaihto epäonnistui'
      },
      send: 'Lähetä',
      cancel: 'Peruuta',
      status: {
        connecting: 'Yhdistetään gatewayhin...',
        connected: 'PicoClaw-istunto yhdistetty',
        disconnected: 'PicoClaw-istunto suljettu',
        stopped: 'Pysäytyspyyntö lähetetty',
        runtimeStarted: 'PicoClaw-runtime käynnistetty',
        runtimeStartFailed: 'PicoClaw-runtimen käynnistys epäonnistui',
        runtimeStopped: 'PicoClaw-runtime pysäytetty',
        runtimeStopFailed: 'PicoClaw-runtimen pysäytys epäonnistui'
      },
      connection: {
        runtime: {
          checking: 'Tarkistetaan',
          ready: 'Runtime valmis',
          stopped: 'Runtime pysäytetty',
          unavailable: 'Runtime ei ole saatavilla',
          configError: 'Määritysvirhe'
        },
        transport: {
          connecting: 'Yhdistetään',
          connected: 'Yhdistetty'
        },
        run: {
          idle: 'Jouten',
          busy: 'Varattu'
        }
      },
      error: {
        lockHeld: 'PicoClaw on käytössä toisessa ikkunassa',
        takenOver: "Toinen ikkuna otti PicoClaw'n haltuunsa",
        authFailed: 'PicoClaw hylkäsi yhteyden',
        upstreamClosed: "Yhteys PicoClaw'iin katkesi"
      },
      tool: {
        screenshot: 'Otetaan kuvakaappaus',
        loadImage: 'Katsotaan kuvakaappausta',
        actions: 'Ohjataan isäntää',
        generic: 'Käytetään: {{name}}',
        type: 'Kirjoitetaan {{text}}',
        hotkey: 'Painetaan {{keys}}',
        click: 'Napsautetaan',
        doubleClick: 'Kaksoisnapsautetaan',
        move: 'Siirretään hiirtä',
        drag: 'Vedetään',
        scroll: 'Vieritetään',
        wait: 'Odotetaan'
      },
      message: {
        toolAction: 'Toiminto',
        observation: 'Havainto',
        screenshot: 'Kuvakaappaus'
      },
      overlay: {
        locked: 'PicoClaw ohjaa laitetta. Käsinsyöttö on keskeytetty.'
      },
      install: {
        install: 'Asenna PicoClaw',
        installing: "Asennetaan PicoClaw'ta",
        success: 'PicoClaw asennettu onnistuneesti',
        failed: "PicoClaw'n asennus epäonnistui",
        uninstalled: 'PicoClaw poistettu onnistuneesti',
        uninstallFailed: 'Poisto epäonnistui',
        requiredTitle: 'PicoClaw ei ole asennettu',
        requiredDescription: 'Asenna PicoClaw ennen PicoClaw-runtimen käynnistämistä.',
        progressDescription: 'PicoClaw ladataan ja asennetaan.',
        stages: {
          preparing: 'Valmistellaan',
          downloading: 'Ladataan',
          extracting: 'Puretaan',
          verifying: 'Varmistetaan',
          installing: 'Asennetaan',
          installed: 'Asennettu',
          install_timeout: 'Aikakatkaisu',
          install_failed: 'Epäonnistui'
        }
      },
      model: {
        requiredTitle: 'Mallin määritys vaaditaan',
        requiredDescription: 'Määritä PicoClaw-malli ennen PicoClaw-chatin käyttöä.',
        docsTitle: 'Määritysopas',
        docsDesc: 'Tuetut mallit ja protokollat',
        menuLabel: 'Määritä malli',
        modelIdentifier: 'Mallin tunniste',
        modelIdentifierPlaceholder: 'openai/gpt-5.4',
        apiBase: 'API:n perus-URL',
        apiBasePlaceholder: 'https://api.example.com/v1',
        apiKey: 'API-avain',
        apiKeyPlaceholder: 'Syötä mallin API-avain',
        apiKeyKeepPlaceholder: 'Jätä tyhjäksi säilyttääksesi nykyisen avaimen',
        save: 'Tallenna',
        saving: 'Tallennetaan',
        saved: 'Mallin määritys tallennettu',
        saveFailed: 'Mallin määrityksen tallennus epäonnistui',
        invalid: 'Mallin tunniste, API:n perus-URL ja API-avain vaaditaan'
      },
      uninstall: {
        confirmTitle: 'Poista PicoClaw',
        confirmQuestion: 'Poistetaanko PicoClaw?',
        confirmContent: 'Tämä poistaa ohjelman ja kaikki sen asetukset.',
        confirmOk: 'Poista'
      },
      history: {
        title: 'Historia',
        loading: 'Ladataan istuntoja...',
        emptyTitle: 'Ei historiaa vielä',
        emptyDescription: 'Aiemmat PicoClaw-istunnot näkyvät täällä.',
        loadFailed: 'Istuntohistorian lataus epäonnistui',
        deleteFailed: 'Istunnon poisto epäonnistui',
        deleteConfirmTitle: 'Poistetaanko istunto?',
        deleteConfirmContent: 'Poistetaanko "{{title}}"?',
        deleteConfirmOk: 'Poista',
        messageCount_one: '{{count}} viesti',
        messageCount_other: '{{count}} viestiä'
      },
      config: {
        startRuntime: 'Käynnistä PicoClaw',
        stopRuntime: 'Pysäytä PicoClaw',
        stopConfirm: 'Pysäytetäänkö PicoClaw?'
      },
      start: {
        title: 'Käynnistä PicoClaw',
        description: 'Käynnistä runtime aloittaaksesi PicoClaw-avustajan käytön.'
      }
    },
    error: {
      title: 'Tapahtui ongelma',
      refresh: 'Päivitä'
    },
    fullscreen: {
      toggle: 'Vaihda koko näyttö'
    },
    menu: {
      collapse: 'Pienennä valikko',
      viewOnly: 'Vain katselu'
    }
  }
};

export default fi;
