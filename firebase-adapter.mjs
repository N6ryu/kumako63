import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js';
export function createPresaleClient({firebaseConfig,appCheckSiteKey}) {
 if(!firebaseConfig?.projectId||!firebaseConfig?.apiKey||!firebaseConfig?.appId||!appCheckSiteKey) throw Error('Firebase設定が未入力です。');
 const app=initializeApp(firebaseConfig),auth=getAuth(app);
 auth.languageCode='ja';
 initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(appCheckSiteKey),isTokenAutoRefreshEnabled:true});
 const fn=getFunctions(app,'asia-northeast1'),call=n=>httpsCallable(fn,n);
 const seats=call('seatAvailabilityV1'),mine=call('myReservationV1'),hold=call('holdSeatsV1'),confirm=call('confirmReservationV1'),release=call('releaseHoldV1'),claim=call('claimMemberV1');
 return {auth,isLink:()=>isSignInWithEmailLink(auth,location.href),user:()=>auth.currentUser,
  sendLink:email=>sendSignInLinkToEmail(auth,email,{url:location.origin+location.pathname,handleCodeInApp:true}),
  async finishLink(email){if(!isSignInWithEmailLink(auth,location.href))throw Error('メールのログインリンクを開いてください。');return (await signInWithEmailLink(auth,email,location.href)).user;},
  logout:()=>signOut(auth),claim:async(data)=>(await claim(data)).data,status:async()=>(await mine({})).data,
  availability:async()=>(await seats({})).data,hold:async(data)=>(await hold(data)).data,
  confirm:async(data)=>(await confirm(data)).data,release:async(id)=>(await release({holdId:id})).data};
}
