import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.testobject.ConditionType
import internal.GlobalVariable as GlobalVariable

TestObject makeTO(String xpath) { TestObject to = new TestObject(); to.addProperty("xpath", ConditionType.EQUALS, xpath); return to }

WebUI.openBrowser(GlobalVariable.BASE_URL + '/')
WebUI.maximizeWindow()
WebUI.setText(makeTO("//input[@name='email']"), GlobalVariable.E2E_LOGIN_EMAIL)
WebUI.setText(makeTO("//input[@name='password']"), GlobalVariable.E2E_LOGIN_PASSWORD)
WebUI.click(makeTO("//button[contains(text(), 'Sign in')]"))
WebUI.waitForElementPresent(makeTO("//a[contains(text(), 'Dashboard')]"), 10)
WebUI.navigateToUrl(GlobalVariable.BASE_URL + '/bots')

WebUI.waitForElementPresent(makeTO("//button[contains(., 'Create Bot')]"), 10)
WebUI.click(makeTO("//button[contains(., 'Create Bot')]"))

WebUI.waitForElementPresent(makeTO("//button[contains(text(), 'Continue')]"), 10)
WebUI.click(makeTO("//button[contains(text(), 'Continue')]"))

WebUI.waitForElementVisible(makeTO("//input[@aria-label='Allocation %']"), 10)
WebUI.setText(makeTO("//input[@aria-label='Allocation %']"), '200')
WebUI.click(makeTO("//button[contains(text(), 'Continue')]"))

WebUI.waitForElementPresent(makeTO("//*[contains(text(), 'Allocation must be between 1 and 100.')]"), 10)
WebUI.verifyElementPresent(makeTO("//*[contains(text(), 'Allocation must be between 1 and 100.')]"), 5)
WebUI.closeBrowser()
